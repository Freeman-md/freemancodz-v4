import assert from "node:assert/strict";
import { homepageUrl } from "./browser.config";
import type { BookingBrowser, BookingPage } from "./booking-browser";
import {
  assessmentPath,
  bookingPath,
  legacyPath,
  changeBookingFixture,
  deliverCheckout,
  readBookingFixture,
  type BookingRoute,
} from "./assessment-checkout-fixture";

export async function checkFreeWorkflowReview(page: BookingPage, engine: BookingBrowser) {
  const phone = engine === "webkit";

  let trusted = false;

  await changeBookingFixture({ reset: true });

  await page.route(
    (url: URL) => url.origin === homepageUrl && url.pathname === bookingPath,
    async (route: BookingRoute) => {
      if (!trusted || route.request().method() !== "POST") {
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

  await page.goto(homepageUrl + legacyPath);
  await page.waitForURL(homepageUrl + assessmentPath);
  assert.equal(
    await page
      .locator("#services-closing-cta")
      .getByRole("link", { name: "Book a free review" })
      .getAttribute("href"),
    bookingPath,
  );

  await page.goto(homepageUrl + "/services");
  await page
    .locator("#services-closing-cta")
    .getByRole("link", { name: "Book a free review" })
    .click();
  await page.waitForURL(homepageUrl + bookingPath);
  await page.getByRole("heading", { name: "Workflow Review", level: 1 }).waitFor();
  assert.match(
    await page.getByRole("complementary").innerText(),
    /Free · 30-minute Workflow Review/,
  );
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  const availability = page.getByRole("button", { name: "See available times" });

  await availability.click();
  await page.getByText("Enter your name.").waitFor();
  await page.getByText("Enter your email address.").waitFor();

  const address = `${engine}@example.org`;

  await page.getByLabel("Full name").fill("Alex Test");
  await page.getByLabel("Email address").fill(address);
  assert.equal(await page.getByLabel("Business name").count(), 0);
  await availability.click();
  await page.getByText(/Available times couldn’t be loaded/).waitFor();
  assert.deepEqual((await readBookingFixture()).writes, []);

  trusted = true;
  await page.getByRole("button", { name: /try again/i }).click();

  const slots = page.locator(".booking-slot");

  await slots.first().waitFor();

  const paidSlot = (
    await slots.evaluateAll((nodes: Element[]) =>
      nodes.map((node) => node.getAttribute("data-booking-slot")),
    )
  ).find((value: string | null) => value && new Date(value).getUTCMinutes() === 0);

  assert.ok(paidSlot);

  const initial = await slots.first().getAttribute("data-booking-slot");

  assert.ok(initial);

  // The organizer can acquire the slot between the availability read and confirmation.
  await slots.first().click();
  await changeBookingFixture({
    busy: [{ start: initial, end: new Date(Date.parse(initial) + 30 * 60_000).toISOString() }],
  });

  const confirm = page.getByRole("button", { name: "Confirm free review" });

  await confirm.click();
  await page.getByText("That time is no longer available. Please choose another.").waitFor();
  await slots.first().waitFor();
  await slots.first().focus();
  await page.keyboard.press("Enter");
  await confirm.click();
  await page.getByRole("heading", { name: "Workflow Review booked" }).waitFor();

  const state = await readBookingFixture();

  assert.deepEqual(state.writes, ["create", "invite"]);
  assert.equal(state.checkout, null);
  assert.deepEqual(state.messages, []);
  assert.equal(state.events.length, 1);

  const [event] = state.events;

  assert.deepEqual(event.attendees, [{ email: address }]);
  assert.equal(event.hangoutLink, "https://meet.google.com/fixture");
  assert.equal(Date.parse(event.end.dateTime) - Date.parse(event.start.dateTime), 30 * 60_000);
  assert.equal((await deliverCheckout(false)).status, 400);

  return { startsAt: paidSlot, address };
}
