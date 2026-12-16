import assert from "node:assert/strict";
import type { ResendEmailInput } from "@/infrastructure/resend/client";
import type { WalkthroughEmailKind, WalkthroughEmailState } from "@/infrastructure/stripe/client";
import {
  walkthroughBookingEmail,
  walkthroughPaymentEmail,
} from "@/modules/notification/email/walkthrough";
import { ShoppingWalkthroughEmailDelivery } from "@/modules/shopping-assistant/email-delivery";
import { type BookingFaults } from "./booking-fixture-data";

export function createBookingEmailDelivery(
  faults: BookingFaults,
  diagnostics: unknown[],
  now: () => number,
) {
  const emails: Record<WalkthroughEmailKind, WalkthroughEmailState> = {
    payment: { attempt: undefined, sent: false },
    booking: { attempt: undefined, sent: false },
  };

  const messages = new Map<string, ResendEmailInput>();

  const emailDelivery = new ShoppingWalkthroughEmailDelivery(
    {
      async send(message) {
        const sent = messages.get(message.idempotencyKey);

        if (sent) {
          assert.deepEqual(sent, message);
        } else {
          messages.set(message.idempotencyKey, message);
        }

        if (faults.losePaymentEmail && message.idempotencyKey.endsWith("/payment")) {
          faults.losePaymentEmail = false;
          throw new Error("Lost Resend acknowledgement");
        }
      },
    },
    {
      async recordWalkthroughEmail(_intent, kind, update) {
        if ("attempt" in update) {
          assert.ok(!emails[kind].attempt || emails[kind].attempt === update.attempt);
        }

        Object.assign(emails[kind], update);
      },
    },
    () => {
      if (faults.senderUnavailable) {
        throw new Error("Missing email configuration");
      }

      return { from: "test@example.test", replyTo: "test@example.test" };
    },
    { payment: walkthroughPaymentEmail, booking: walkthroughBookingEmail },
    { error: (event, context) => diagnostics.push({ event, context }) },
    now,
  );

  return { emails, messages, emailDelivery };
}
