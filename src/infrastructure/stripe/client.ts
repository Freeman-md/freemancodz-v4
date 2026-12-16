import "server-only";

import Stripe from "stripe";
import { WORKFLOW_ASSESSMENT_TITLE } from "@/contracts/workflow-assessment.contract";
import type { getStripeConfig } from "@/infrastructure/config/env";
import { readCheckoutPayment } from "./checkout-payment";
import {
  markFulfilled,
  readFullRefundStatus,
  recordWalkthroughEmail,
  refund,
  refundPurpose,
  type WalkthroughEmailKind,
} from "./payment-intent";

export type { WalkthroughEmailKind, WalkthroughEmailState } from "./payment-intent";

const checkoutEvents = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);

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

    return readCheckoutPayment(client, id, config.live);
  }

  async readFullRefundStatus(paymentIntent: string, amount: number) {
    return readFullRefundStatus(this.connect().client, paymentIntent, amount);
  }

  async recordWalkthroughEmail(
    paymentIntent: string,
    kind: WalkthroughEmailKind,
    update: { attempt: string } | { sent: true },
  ) {
    return recordWalkthroughEmail(this.connect().client, paymentIntent, kind, update);
  }

  async markFulfilled(paymentIntent: string, assessmentStartsAt?: string) {
    return markFulfilled(this.connect().client, paymentIntent, assessmentStartsAt);
  }

  async refund(paymentIntent: string) {
    return refund(this.connect().client, paymentIntent);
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
