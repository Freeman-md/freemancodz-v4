import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import {
  shoppingCheckoutMetadataSchema,
  type ShoppingBookingInput,
} from "@/contracts/shopping-assistant-booking.contract";
import {
  WORKFLOW_ASSESSMENT_TITLE,
  workflowAssessmentCheckoutMetadataSchema,
  type WorkflowAssessmentBookingInput,
} from "@/contracts/workflow-assessment.contract";
import type { StripeCheckoutClient } from "@/infrastructure/stripe/client";

export const offers = {
  shopping_walkthrough: {
    scope: "shopping-assistant",
    checkoutProofScope: "shopping-walkthrough-checkout",
    title: "Shopping Assistant walkthrough call",
  },
  workflow_assessment: {
    scope: "workflow-assessment",
    checkoutProofScope: "workflow-assessment-checkout",
    title: WORKFLOW_ASSESSMENT_TITLE,
  },
} as const;

export type BookingPurpose = keyof typeof offers;
export type CheckoutBookingInput = ShoppingBookingInput | WorkflowAssessmentBookingInput;
export type CheckoutPayment = Awaited<ReturnType<StripeCheckoutClient["readPayment"]>>;

export function verifyCheckout(
  payment: CheckoutPayment,
  purpose: BookingPurpose,
  getSecret: () => string,
) {
  const schema =
    purpose === "workflow_assessment"
      ? workflowAssessmentCheckoutMetadataSchema
      : shoppingCheckoutMetadataSchema;

  const details = schema.parse(payment.metadata);

  const proof = checkoutProof(
    purpose,
    getSecret,
    details,
    details.amount,
    details.eventId,
    "delivery" in details ? details.delivery : undefined,
  );

  if (!timingSafeEqual(Buffer.from(proof, "hex"), Buffer.from(details.proof, "hex"))) {
    throw new Error("The walkthrough checkout cannot be verified.");
  }

  if (payment.currency !== "gbp" || payment.amount !== details.amount) {
    throw new Error("The walkthrough payment does not match its checkout details.");
  }

  return details;
}

export function reservationProof(
  purpose: BookingPurpose,
  getSecret: () => string,
  eventId: string,
  { startsAt, name, email }: ShoppingBookingInput,
  paidSessionId: string | null,
) {
  return createHmac("sha256", getSecret())
    .update(
      JSON.stringify([
        offers[purpose].scope,
        eventId,
        startsAt,
        name,
        email,
        ...(paidSessionId ? [paidSessionId] : []),
      ]),
    )
    .digest("hex");
}

export function checkoutProof(
  purpose: BookingPurpose,
  getSecret: () => string,
  details: CheckoutBookingInput,
  amount: number,
  eventId: string,
  delivery?: "resend-v1",
) {
  const { attemptId, startsAt, name, email } = details;

  const business =
    "businessName" in details
      ? [
          details.businessName,
          details.website,
          details.industry,
          details.businessDescription,
          details.challenge,
        ]
      : [];

  return createHmac("sha256", getSecret())
    .update(
      JSON.stringify([
        offers[purpose].checkoutProofScope,
        eventId,
        attemptId,
        startsAt,
        name,
        email,
        amount,
        "gbp",
        ...business,
        ...(delivery ? [delivery] : []),
      ]),
    )
    .digest("hex");
}
