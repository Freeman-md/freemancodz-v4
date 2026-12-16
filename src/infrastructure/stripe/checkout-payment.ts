import "server-only";

import type Stripe from "stripe";

import type { WalkthroughEmailKind, WalkthroughEmailState } from "./payment-intent";

export async function readCheckoutPayment(client: Stripe, id: string, live: boolean) {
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
    matchesMode: session.mode === "payment" && session.livemode === live,
    expired: session.status === "expired",
    paid:
      session.mode === "payment" &&
      session.status === "complete" &&
      session.payment_status === "paid" &&
      session.livemode === live,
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
