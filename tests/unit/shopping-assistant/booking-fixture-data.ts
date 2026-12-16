import { createHash, createHmac } from "node:crypto";
import { workflowAssessmentBookingSchema } from "@/contracts/workflow-assessment.contract";

export const input = {
  attemptId: "00000000-0000-4000-8000-000000000001",
  startsAt: "2026-12-09T12:00:00.000Z",
  name: "Test Shopper",
  email: "visitor@example.test",
};

export const ip = "192.0.2.1";

export const returnUrl = "https://portfolio.example.test/services/shopping-assistant";

export const CHECKOUT_LINK = "https://checkout.stripe.com/c/pay/fixture";

export const STRIPE_PAYMENT = "pi_fixture";

export const CHECKOUT_PROOF_FIXTURE = "test-only-proof-key";

export const assessmentInput = workflowAssessmentBookingSchema.parse({
  ...input,
  businessName: "Fixture business",
  website: "https://fixture.example.test",
  industry: "Design",
  businessDescription: "A design studio with a small operations team.",
  challenge: "Client briefs arrive in different places.",
});

export const assessmentReturnUrl = "https://portfolio.example.test/services/assessment/book";

export function issuedShoppingCheckout(delivery?: "resend-v1") {
  const amount = 500;

  const eventId = createHash("sha256")
    .update(`shopping-assistant:paid:${input.startsAt}`)
    .digest("hex");

  const proof = createHmac("sha256", CHECKOUT_PROOF_FIXTURE)
    .update(
      JSON.stringify([
        "shopping-walkthrough-checkout",
        eventId,
        input.attemptId,
        input.startsAt,
        input.name,
        input.email,
        amount,
        "gbp",
        ...(delivery ? [delivery] : []),
      ]),
    )
    .digest("hex");

  return {
    attemptId: input.attemptId,
    amount,
    metadata: {
      ...input,
      eventId,
      proof,
      purpose: "shopping_walkthrough",
      amount: String(amount),
      ...(delivery && { delivery }),
    },
  };
}

export function createBookingFaults() {
  return {
    guardUnavailable: false,
    lostInsert: false,
    lostInvite: false,
    removeGuestAfterInvite: false,
    delayedMeet: false,
    staleSlot: false,
    versionConflict: false,
    addOtherGuest: false,
    transientUpdate: false,
    transientRead: false,
    alwaysTransient: false,
    losePaymentEmail: false,
    senderUnavailable: false,
  };
}

export type BookingFaults = ReturnType<typeof createBookingFaults>;
