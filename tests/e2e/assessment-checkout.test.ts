import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { homepageUrl } from "./browser.config";
import { withBookingBrowser } from "./booking-browser";
import { startAssessmentCheckout } from "./assessment-checkout-start";
import { verifyLegacyCheckout } from "./assessment-legacy-checkout";
import {
  bookingPath,
  inFixture,
  changeBookingFixture,
  deliverCheckout,
  readBookingFixture,
} from "./assessment-checkout-fixture";

for (const engine of ["chromium", "webkit"] as const) {
  test(
    `${engine}: assessment sales, Stripe Checkout and booking status`,
    { timeout: 90_000 },
    async () => {
      await assertDisposableApp(homepageUrl);

      const phone = engine === "webkit";

      await withBookingBrowser(
        engine,
        { phone, desktopHeight: 900, reducedMotion: phone ? "reduce" : "no-preference" },
        async (page) => {
          const { started, availability, address } = await startAssessmentCheckout(page, engine);

          await page.goto(inFixture(new URL(started.checkout.cancelUrl)));
          await page.getByText(/You left Stripe Checkout/).waitFor();
          await availability.waitFor();

          const returned = new URL(
            started.checkout.successUrl.replace("{CHECKOUT_SESSION_ID}", started.checkout.id),
          );

          assert.equal(returned.searchParams.get("session_id"), started.checkout.id);
          assert.equal(returned.pathname, bookingPath);
          assert.equal(returned.hash, "#booking-status");

          const returnPage = await page.goto(inFixture(returned));

          assert.equal(returnPage?.headers()["referrer-policy"], "strict-origin");
          const receipt = page.locator("#booking-status");

          await receipt
            .getByRole("heading", {
              name: /Checking your payment|Waiting for payment confirmation/,
            })
            .waitFor();
          assert.equal(
            await receipt.getByRole("heading", { name: "Assessment booked" }).count(),
            0,
          );
          assert.equal(await page.getByLabel("Business name").count(), 0);

          await changeBookingFixture({ paid: true });
          await receipt.getByRole("heading", { name: "Payment received" }).waitFor();
          assert.deepEqual((await readBookingFixture()).writes, []);

          const { startsAt } = started.checkout.metadata;

          if (phone) {
            await changeBookingFixture({
              busy: [
                {
                  start: startsAt,
                  end: new Date(Date.parse(startsAt) + 60 * 60_000).toISOString(),
                },
              ],
            });
          }

          assert.equal((await deliverCheckout()).status, 204);
          assert.equal((await deliverCheckout()).status, 204);

          const settled = await readBookingFixture();

          assert.deepEqual(settled.writes, phone ? [] : ["create", "invite"]);
          assert.equal(settled.refunds, phone ? 1 : 0);
          assert.equal(settled.airtableRequests, 0);
          assert.deepEqual(settled.messages, []);

          if (!phone) {
            const [event] = settled.events;

            assert.equal(event.visibility, "private");
            assert.deepEqual(event.attendees, [{ email: address }]);
            assert.equal(event.hangoutLink, "https://meet.google.com/fixture");
            assert.equal(
              Date.parse(event.end.dateTime) - Date.parse(event.start.dateTime),
              60 * 60_000,
            );
            assert.doesNotMatch(event.description, /Private fixture note|Fixture Business/);
            assert.deepEqual(settled.settlement, {
              fulfilled: true,
              bookingPurpose: "workflow_assessment",
              bookingStartsAt: startsAt,
            });
          } else {
            assert.equal(settled.settlement.fulfilled, false);
          }

          await receipt
            .getByRole("heading", {
              name: phone ? "Payment refunded" : "Assessment booked",
            })
            .waitFor();
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          await page.goto(`${homepageUrl}${bookingPath}?checkout=returned&session_id=invalid`);
          await receipt.getByRole("heading", { name: "Booking status unavailable" }).waitFor();

          await verifyLegacyCheckout(page, engine, phone, startsAt);
        },
      );
    },
  );
}
