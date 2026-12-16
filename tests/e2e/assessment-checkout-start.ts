import assert from "node:assert/strict";
import { homepageUrl } from "./browser.config";
import type { BookingBrowser, BookingPage } from "./booking-browser";
import {
  STRIPE_FIXTURE_CHECKOUT,
  assessmentPath,
  bookingPath,
  legacyPath,
  changeBookingFixture,
  deliverCheckout,
  readBookingFixture,
  type BookingRoute,
} from "./assessment-checkout-fixture";

export async function startAssessmentCheckout(page: BookingPage, engine: BookingBrowser) {
  const phone = engine === "webkit";

  await changeBookingFixture({ reset: true });

  await page.route(
    (url: URL) => url.origin === homepageUrl && url.pathname === bookingPath,
    async (route: BookingRoute) => {
      if (route.request().method() !== "POST") {
        return route.continue();
      }

      const headers = route.request().headers();

      assert.equal(headers.origin, homepageUrl);

      const response = await route.fetch({
        maxRedirects: 0,
        headers: {
          ...headers,
          origin: `https://${new URL(homepageUrl).host}`,
          "x-vercel-forwarded-for": phone ? "192.0.2.13" : "192.0.2.12",
        },
      });

      return route.fulfill({ response });
    },
  );

  await page.route(STRIPE_FIXTURE_CHECKOUT, (route: BookingRoute) =>
    route.fulfill({
      body: "Stripe hosted Checkout fixture",
      contentType: "text/html",
    }),
  );

  await page.goto(homepageUrl + legacyPath);
  await page.waitForURL(homepageUrl + assessmentPath);
  await page.waitForFunction(() => {
    const assessment = document.querySelector("#workflow-assessment")?.getBoundingClientRect();

    const header = document.querySelector(".site-nav")?.getBoundingClientRect();

    return Boolean(
      assessment &&
      header &&
      assessment.top >= header.bottom - 1 &&
      assessment.top < innerHeight / 3,
    );
  });

  const assessment = page.locator("#workflow-assessment");

  await assessment
    .getByRole("heading", {
      name: "What could this look like for your business?",
    })
    .waitFor();
  await assessment.getByRole("link", { name: "Book your assessment" }).click();
  await page.waitForURL(homepageUrl + bookingPath);

  await page
    .getByRole("heading", {
      name: "Personalised Workflow Assessment",
      level: 1,
    })
    .waitFor();
  assert.match(await page.getByRole("complementary").innerText(), /£100/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  const availability = page.getByRole("button", {
    name: "See available times",
  });

  await availability.click();
  await page.getByText("Enter your name.").waitFor();
  await page.getByText("Enter your email address.").waitFor();

  const address = `${engine}@example.org`;

  await page.getByLabel("Full name").fill("Alex Test");
  await page.getByLabel("Email address").fill(address);
  await page.getByLabel("Business name").fill("Fixture Business");
  await page.getByLabel("Website").fill("example.org");
  await page.getByLabel("Industry").fill("Design");
  await page.getByLabel("What does your business do?").fill("We design signs for shops.");
  await page.getByLabel("What would you like to improve?").fill("Private fixture note");
  await availability.click();

  const times = page.getByRole("region", { name: "Choose a time" });

  const slots = times.locator("[data-booking-slot]");

  await slots.first().waitFor();
  assert.ok(
    (await slots.allTextContents()).every((time: string) => /^(12|13):00$/.test(time.trim())),
  );
  await slots.first().click();
  await times.getByRole("button", { name: "Pay £100 with Stripe" }).click();
  await page.waitForURL(STRIPE_FIXTURE_CHECKOUT);

  const started = await readBookingFixture();

  assert.equal(started.checkout.amount, 10_000);
  assert.equal(started.checkout.currency, "gbp");
  assert.equal(started.checkout.metadata.purpose, "workflow_assessment");
  assert.equal(started.checkout.metadata.businessName, "Fixture Business");
  assert.equal(started.checkout.metadata.challenge, "Private fixture note");
  assert.deepEqual(started.writes, []);

  assert.equal((await deliverCheckout(false)).status, 400);
  assert.equal((await deliverCheckout()).status, 204);
  assert.deepEqual((await readBookingFixture()).writes, []);

  return { started, availability, address };
}
