import "server-only";

import {
  workflowAssessmentBookingSchema,
  type WorkflowAssessmentReceipt,
} from "@/contracts/workflow-assessment.contract";
import type { StripeCheckoutClient } from "@/infrastructure/stripe/client";
import { verifyCheckout, type BookingPurpose } from "./checkout-details";

type CheckoutReceiptDependencies = {
  stripe: Pick<StripeCheckoutClient, "readPayment" | "readFullRefundStatus">;
  purpose: BookingPurpose;
  getSecret: () => string;
};

export async function readCheckoutReceipt(
  { stripe, purpose, getSecret }: CheckoutReceiptDependencies,
  id: string,
): Promise<WorkflowAssessmentReceipt> {
  const payment = await stripe.readPayment(id);

  if (payment.metadata?.purpose !== purpose || !payment.matchesMode || payment.expired) {
    return { status: "unavailable" };
  }

  const details = verifyCheckout(payment, purpose, getSecret);

  if (!payment.paid || !payment.paymentIntent) {
    return { status: "checking" };
  }

  if (payment.fulfilled || payment.refunded || payment.refundRequested) {
    // Dashboard refunds can exist without the marker set by this application.
    const refund = await stripe.readFullRefundStatus(payment.paymentIntent, details.amount);

    if (refund === "succeeded") {
      return { status: "refunded" };
    }

    if (refund === "pending" || payment.refundRequested) {
      return { status: "refund_pending" };
    }
  }

  if (!payment.fulfilled) {
    return { status: "payment_received" };
  }

  if (purpose === "shopping_walkthrough") {
    return { status: "confirmed" };
  }

  const bookedTime = workflowAssessmentBookingSchema.shape.startsAt.safeParse(
    payment.fulfilledStartsAt,
  );

  return {
    status: "confirmed",
    startsAt: bookedTime.success ? bookedTime.data : details.startsAt,
  };
}
