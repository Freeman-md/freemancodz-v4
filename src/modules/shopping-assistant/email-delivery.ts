import "server-only";

import { createHash } from "node:crypto";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import type { Logger } from "@/infrastructure/logging/logger";
import type { ResendClient, ResendEmailInput } from "@/infrastructure/resend/client";
import type {
  StripeCheckoutClient,
  WalkthroughEmailKind,
  WalkthroughEmailState,
} from "@/infrastructure/stripe/client";
import type {
  walkthroughBookingEmail,
  walkthroughPaymentEmail,
} from "@/modules/notification/email/walkthrough";
import { walkthroughInvite } from "./calendar-invite";

type Payment = {
  intent: string;
  createdAt?: number;
  emails: Record<WalkthroughEmailKind, WalkthroughEmailState>;
};

type Buyer = { name: string; email: string; amount: number };

type Message = Pick<ResendEmailInput, "subject" | "text" | "html" | "attachments">;

const retryWindowSeconds = 23 * 60 * 60;

export class ShoppingWalkthroughEmailDelivery {
  constructor(
    private readonly sender: Pick<ResendClient, "send">,
    private readonly stripe: Pick<StripeCheckoutClient, "recordWalkthroughEmail">,
    private readonly senderConfig: () => { from: string; replyTo: string },
    private readonly templates: {
      payment: typeof walkthroughPaymentEmail;
      booking: typeof walkthroughBookingEmail;
    },
    private readonly logger: Pick<Logger, "error">,
    private readonly now = () => Date.now(),
  ) {}

  payment(payment: Payment, buyer: Buyer, receiptUrl?: string) {
    const receipt = receiptUrl && URL.parse(receiptUrl);

    return this.send(
      payment,
      "payment",
      buyer.email,
      this.templates.payment({
        name: buyer.name,
        amountPence: buyer.amount,
        receiptUrl:
          receipt && receipt.origin === "https://pay.stripe.com" ? receipt.href : undefined,
      }),
    );
  }

  booking(payment: Payment, buyer: Buyer, event: CalendarEvent) {
    if (payment.emails.booking.sent) {
      return Promise.resolve();
    }

    if (!event.invitation || !event.guests.some((guest) => guest.toLowerCase() === buyer.email)) {
      throw new Error("The walkthrough invitation details are unavailable.");
    }

    const { endsAt, meetUrl } = event.invitation;

    return this.send(payment, "booking", buyer.email, {
      ...this.templates.booking({ name: buyer.name, startsAt: event.startsAt, endsAt, meetUrl }),
      attachments: [
        {
          filename: "shopping-assistant-walkthrough.ics",
          content: Buffer.from(
            walkthroughInvite({ ...event.invitation, startsAt: event.startsAt }, buyer.email),
          ).toString("base64"),
          content_type: "text/calendar; method=REQUEST; charset=UTF-8",
        },
      ],
    });
  }

  private async send(payment: Payment, kind: WalkthroughEmailKind, to: string, message: Message) {
    const state = payment.emails[kind];

    if (state.sent) {
      return;
    }

    let sender: ReturnType<typeof this.senderConfig>;

    try {
      sender = this.senderConfig();
    } catch {
      this.logger.error("shopping_assistant.email_needs_attention", {
        kind,
        reason: "sender_unavailable",
      });
      throw new Error("The walkthrough email sender is unavailable.");
    }

    const payload = { ...sender, to, ...message };

    const fingerprint = createHash("sha256").update(JSON.stringify(payload)).digest("hex");

    // Anchor the deadline to the PaymentIntent so a replay cannot open a fresh send window.
    const deadline = (payment.createdAt ?? 0) + retryWindowSeconds;

    const attempt = `resend-v1:${deadline}:${fingerprint}`;

    const expired = deadline <= Math.floor(this.now() / 1000);

    if (expired || (state.attempt && state.attempt !== attempt)) {
      this.logger.error("shopping_assistant.email_needs_attention", {
        kind,
        reason: expired ? "send_window_expired" : "payload_changed",
      });
      throw new Error("The walkthrough email needs reconciliation.");
    }

    if (!state.attempt) {
      try {
        await this.stripe.recordWalkthroughEmail(payment.intent, kind, { attempt });
      } catch {
        this.logger.error("shopping_assistant.email_needs_attention", {
          kind,
          reason: "attempt_unconfirmed",
        });
        throw new Error("The walkthrough email attempt needs reconciliation.");
      }
    }

    try {
      await this.sender.send({
        ...payload,
        idempotencyKey: `shopping-walkthrough/${payment.intent}/${kind}`,
      });
      await this.stripe.recordWalkthroughEmail(payment.intent, kind, { sent: true });
    } catch {
      this.logger.error("shopping_assistant.email_needs_attention", {
        kind,
        reason: "delivery_unconfirmed",
      });
      throw new Error("The walkthrough email delivery is unconfirmed.");
    }
  }
}
