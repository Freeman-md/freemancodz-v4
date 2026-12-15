import "server-only";

import Stripe from "stripe";
import { WORKFLOW_ASSESSMENT_TITLE } from "@/contracts/workflow-assessment.contract";
import type { getStripeConfig } from "@/infrastructure/config/env";

const refundPurpose = "walkthrough_slot_unavailable";

const checkoutEvents = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);

export type WalkthroughEmailKind = "payment" | "booking";

export type WalkthroughEmailState = { attempt: string | undefined; sent: boolean };

type CheckoutRequest = {
  attemptId: string;
  amount: number;
  email: string;
  returnUrl: string;
  expiresAt: number;
  metadata: Record<string, string>;
};

export class StripeCheckoutClient {
  constructor(private readonly getConfig: typeof getStripeConfig) {}

  async create(input: CheckoutRequest) {
    const { client } = this.connect();

    const assessment = input.metadata.purpose === "workflow_assessment";

    const session = await client.checkout.sessions.create(
      {
        mode: "payment",
        allowed_payment_method_types: ["card"],
        ...(!assessment && { integration_identifier: "shopping-walkthrough-w7cf9mqs" }),
        customer_email: input.email,
        expires_at: input.expiresAt,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "gbp",
              unit_amount: input.amount,
              product_data: {
                name: assessment
                  ? WORKFLOW_ASSESSMENT_TITLE
                  : "Shopping Assistant walkthrough · 25 minutes",
              },
            },
          },
        ],
        metadata: input.metadata,
        adaptive_pricing: { enabled: false },
        success_url:
          input.returnUrl + "?checkout=returned&session_id={CHECKOUT_SESSION_ID}#booking-status",
        cancel_url:
          input.returnUrl +
          (assessment
            ? "?checkout=cancelled#assessment-booking"
            : "?checkout=cancelled#store-walkthrough"),
      },
      {
        idempotencyKey: `${assessment ? "workflow-assessment" : "shopping-walkthrough"}:${input.attemptId}`,
      },
    );

    const url = session.url && URL.parse(session.url);

    if (!url || url.origin !== "https://checkout.stripe.com") {
      throw new Error("Stripe did not return a checkout URL.");
    }

    return url.href;
  }

  event(body: string, signature: string) {
    const { client, config } = this.connect();

    let event: Stripe.Event;

    try {
      event = client.webhooks.constructEvent(body, signature, config.webhookSecret);
    } catch {
      return { status: "invalid" } as const;
    }

    if (event.livemode !== config.live) {
      return { status: "invalid" } as const;
    }

    if (event.type === "refund.failed" && event.data.object.metadata?.purpose === refundPurpose) {
      return { status: "refund_failed" } as const;
    }

    if (!checkoutEvents.has(event.type) || !("id" in event.data.object)) {
      return { status: "ignored" } as const;
    }

    return { status: "checkout", id: event.data.object.id } as const;
  }

  async readPayment(id: string) {
    const { client, config } = this.connect();

    const session = await client.checkout.sessions.retrieve(id, {
      expand: ["payment_intent.latest_charge"],
    });

    const intent = session.payment_intent;

    const charge = typeof intent === "object" ? intent?.latest_charge : null;

    const intentMetadata = typeof intent === "object" ? intent?.metadata : null;

    const fulfilledStartsAt =
      intentMetadata?.booking_purpose === "workflow_assessment"
        ? intentMetadata.booking_starts_at
        : undefined;

    return {
      id: session.id,
      amount: session.amount_total,
      currency: session.currency,
      metadata: session.metadata,
      matchesMode: session.mode === "payment" && session.livemode === config.live,
      expired: session.status === "expired",
      paid:
        session.mode === "payment" &&
        session.status === "complete" &&
        session.payment_status === "paid" &&
        session.livemode === config.live,
      paymentIntent: typeof intent === "object" ? (intent?.id ?? null) : intent,
      refunded: typeof charge === "object" && !!charge && charge.amount_refunded > 0,
      fulfilled: intentMetadata?.walkthrough_fulfilled === "true",
      ...(fulfilledStartsAt && { fulfilledStartsAt }),
      refundRequested: intentMetadata?.walkthrough_refund === "requested",
      receiptUrl: typeof charge === "object" ? (charge?.receipt_url ?? undefined) : undefined,
      paymentCreatedAt: typeof intent === "object" ? intent?.created : undefined,
      emails: {
        payment: {
          attempt: intentMetadata?.walkthrough_payment_email_attempt,
          sent: intentMetadata?.walkthrough_payment_email_sent === "true",
        },
        booking: {
          attempt: intentMetadata?.walkthrough_booking_email_attempt,
          sent: intentMetadata?.walkthrough_booking_email_sent === "true",
        },
      } satisfies Record<WalkthroughEmailKind, WalkthroughEmailState>,
    };
  }

  async readFullRefundStatus(paymentIntent: string, amount: number) {
    const { client } = this.connect();

    const refunds = await client.refunds.list({ payment_intent: paymentIntent, limit: 100 });

    let refunded = 0;

    let pending = 0;

    for (const refund of refunds.data) {
      if (refund.status === "succeeded") {
        refunded += refund.amount;
      } else if (refund.status === "pending" || refund.status === "requires_action") {
        pending += refund.amount;
      }
    }

    if (refunded >= amount) {
      return "succeeded";
    }

    return refunded + pending >= amount ? "pending" : null;
  }

  async recordWalkthroughEmail(
    paymentIntent: string,
    kind: WalkthroughEmailKind,
    update: { attempt: string } | { sent: true },
  ) {
    const { client } = this.connect();

    const key = `walkthrough_${kind}_email`;

    if ("attempt" in update) {
      const field = key + "_attempt";

      try {
        await client.paymentIntents.update(
          paymentIntent,
          { metadata: { [field]: update.attempt } },
          { idempotencyKey: `walkthrough-email/${paymentIntent}/${kind}/attempt` },
        );
      } catch {
        // Stripe can replay a cached error even when the initial marker write succeeded.
        const saved = await client.paymentIntents.retrieve(paymentIntent);

        if (saved.metadata[field] !== update.attempt) {
          throw new Error("The walkthrough email attempt was not recorded.");
        }
      }

      return;
    }

    await client.paymentIntents.update(paymentIntent, {
      metadata: { [key + "_sent"]: "true" },
    });
  }

  async markFulfilled(paymentIntent: string, assessmentStartsAt?: string) {
    const { client } = this.connect();

    await client.paymentIntents.update(paymentIntent, {
      metadata: {
        walkthrough_fulfilled: "true",
        ...(assessmentStartsAt && {
          booking_purpose: "workflow_assessment",
          booking_starts_at: assessmentStartsAt,
        }),
      },
    });
  }

  async refund(paymentIntent: string) {
    const { client } = this.connect();

    const metadata = { purpose: refundPurpose };

    await client.paymentIntents.update(paymentIntent, {
      metadata: { walkthrough_refund: "requested" },
    });
    const existing = await client.refunds.list({ payment_intent: paymentIntent, limit: 10 });

    const recognised = existing.data.find(
      (refund) => refund.metadata?.purpose === metadata.purpose,
    );

    const refund =
      recognised ??
      (await client.refunds.create(
        { payment_intent: paymentIntent, metadata },
        { idempotencyKey: "shopping-walkthrough-refund:" + paymentIntent },
      ));

    if (refund.status !== "succeeded" && refund.status !== "pending") {
      throw new Error("Stripe did not accept the refund.");
    }
  }

  private connect() {
    const config = this.getConfig();

    if (!config) {
      throw new Error("Stripe Checkout is unavailable.");
    }

    return {
      config,
      client: new Stripe(config.apiKey, {
        httpClient: Stripe.createFetchHttpClient(),
        timeout: 10_000,
        maxNetworkRetries: 1,
      }),
    };
  }
}
