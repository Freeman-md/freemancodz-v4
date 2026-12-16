import "server-only";

import type Stripe from "stripe";

export const refundPurpose = "walkthrough_slot_unavailable";

export type WalkthroughEmailKind = "payment" | "booking";

export type WalkthroughEmailState = { attempt: string | undefined; sent: boolean };

export async function readFullRefundStatus(client: Stripe, paymentIntent: string, amount: number) {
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

export async function recordWalkthroughEmail(
  client: Stripe,
  paymentIntent: string,
  kind: WalkthroughEmailKind,
  update: { attempt: string } | { sent: true },
) {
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

export async function markFulfilled(
  client: Stripe,
  paymentIntent: string,
  assessmentStartsAt?: string,
) {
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

export async function refund(client: Stripe, paymentIntent: string) {
  const metadata = { purpose: refundPurpose };

  await client.paymentIntents.update(paymentIntent, {
    metadata: { walkthrough_refund: "requested" },
  });
  const existing = await client.refunds.list({ payment_intent: paymentIntent, limit: 10 });

  const recognised = existing.data.find((refund) => refund.metadata?.purpose === metadata.purpose);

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
