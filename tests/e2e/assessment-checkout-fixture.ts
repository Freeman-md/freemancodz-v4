import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { homepageUrl } from "./browser.config";

export const STRIPE_FIXTURE_CHECKOUT = "https://checkout.stripe.com/c/pay/disposable-fixture";

export const bookingPath = "/services/assessment/book";

export const assessmentPath = "/services-old#workflow-assessment";

export const legacyPath = "/services/shopping-assistant";

export type BookingRoute = {
  request(): { method(): string; headers(): Record<string, string> };
  continue(): Promise<void>;
  fetch(options: { headers: Record<string, string>; maxRedirects: number }): Promise<unknown>;
  fulfill(options: { body: string; contentType: string } | { response: unknown }): Promise<void>;
};

function bookingFixtureControl() {
  const target = new URL("/control", process.env.STUDY_ABROAD_FIXTURE_ORIGIN);

  assert.equal(target.protocol, "http:");
  assert.equal(target.hostname, "127.0.0.1");

  return target;
}

export async function changeBookingFixture(body: object) {
  const response = await fetch(bookingFixtureControl(), {
    method: "POST",
    body: JSON.stringify(body),
  });

  assert.equal(response.status, 200);
}

export async function readBookingFixture() {
  return (await fetch(bookingFixtureControl())).json();
}

export function deliverCheckout(valid = true) {
  const body = JSON.stringify({
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: "cs_test_disposable_fixture" } },
  });

  const time = Math.floor(Date.now() / 1000);

  const signature = createHmac("sha256", "whsec_disposable_fixture_only")
    .update(`${time}.${body}`)
    .digest("hex");

  return fetch(new URL("/api/stripe/walkthrough", homepageUrl), {
    method: "POST",
    headers: {
      "Stripe-Signature": `t=${time},v1=${valid ? signature : "fixture-invalid"}`,
    },
    body,
  });
}

export function inFixture(url: URL) {
  return homepageUrl + url.pathname + url.search + url.hash;
}
