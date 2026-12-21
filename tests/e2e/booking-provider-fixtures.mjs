import { createHash, createHmac } from "node:crypto";

export const BOOKING_FIXTURE_PROOF = "disposable-paid-booking-fixture";
export const STRIPE_FIXTURE_SIGNING_SECRET = "whsec_disposable_fixture_only";
export const STRIPE_FIXTURE_CHECKOUT = "https://checkout.stripe.com/c/pay/disposable-fixture";
export const TEST_INVITE = "00000000-0000-4000-8000-000000000021";
export const PROSPECT_ID = "recBookingFixture";

export function respond(response, data, status = 200) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}

export async function requestText(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString("utf8");
}

export async function requestJson(request) {
  return JSON.parse(await requestText(request));
}

export function legacyCheckout({ startsAt, email }) {
  const attemptId = "00000000-0000-4000-8000-000000000023";

  const name = "Legacy Test Shopper";

  const amount = 500;

  const currency = "gbp";

  const delivery = "resend-v1";

  const eventId = createHash("sha256").update(`shopping-assistant:paid:${startsAt}`).digest("hex");

  const proof = createHmac("sha256", BOOKING_FIXTURE_PROOF)
    .update(
      JSON.stringify([
        "shopping-walkthrough-checkout",
        eventId,
        attemptId,
        startsAt,
        name,
        email,
        amount,
        currency,
        delivery,
      ]),
    )
    .digest("hex");

  return {
    id: "cs_test_disposable_fixture",
    created: Math.floor(Date.now() / 1000),
    amount,
    currency,
    metadata: {
      attemptId,
      startsAt,
      name,
      email,
      amount: String(amount),
      eventId,
      purpose: "shopping_walkthrough",
      delivery,
      proof,
    },
  };
}

export function issuedAssessment({ startsAt, email }) {
  const details = {
    attemptId: "00000000-0000-4000-8000-000000000024",
    startsAt,
    name: "Assessment Fixture",
    email,
    businessName: "Fixture Business",
    website: "",
    industry: "Design",
    businessDescription: "Private fixture note",
    challenge: "",
  };

  const eventId = createHash("sha256").update(`workflow-assessment:paid:${startsAt}`).digest("hex");

  const amount = 10_000;

  const currency = "gbp";

  const proof = createHmac("sha256", BOOKING_FIXTURE_PROOF)
    .update(
      JSON.stringify([
        "workflow-assessment-checkout",
        eventId,
        details.attemptId,
        startsAt,
        details.name,
        email,
        amount,
        currency,
        details.businessName,
        details.website,
        details.industry,
        details.businessDescription,
        details.challenge,
      ]),
    )
    .digest("hex");

  return {
    id: "cs_test_disposable_fixture",
    created: Math.floor(Date.now() / 1000),
    amount,
    currency,
    metadata: {
      ...details,
      amount: String(amount),
      eventId,
      purpose: "workflow_assessment",
      proof,
    },
  };
}
