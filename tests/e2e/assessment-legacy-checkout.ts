import assert from "node:assert/strict";
import { homepageUrl } from "./browser.config";
import type { BookingBrowser, BookingPage } from "./booking-browser";
import {
  bookingPath,
  legacyPath,
  changeBookingFixture,
  deliverCheckout,
  readBookingFixture,
} from "./assessment-checkout-fixture";

export async function verifyLegacyCheckout(
  page: BookingPage,
  engine: BookingBrowser,
  phone: boolean,
  startsAt: string,
) {
  const receipt = page.locator("#booking-status");

  const availability = page.getByRole("button", { name: "See available times" });

  const legacyEmail = `legacy-${engine}@example.test`;

  await changeBookingFixture({
    reset: true,
    legacyCheckout: { startsAt, email: legacyEmail },
  });
  const legacyCheckout = (await readBookingFixture()).checkout;

  const legacyReturn = new URL(legacyPath, homepageUrl);

  legacyReturn.searchParams.set("checkout", "returned");
  legacyReturn.searchParams.set("session_id", legacyCheckout.id);
  legacyReturn.hash = "booking-status";

  const redirect = await fetch(legacyReturn, { redirect: "manual" });

  assert.equal(redirect.status, 303);
  assert.equal(redirect.headers.get("referrer-policy"), "no-referrer");
  const destination = new URL(redirect.headers.get("location") ?? "", homepageUrl);

  assert.equal(destination.pathname, bookingPath);
  assert.equal(destination.searchParams.get("session_id"), legacyCheckout.id);
  assert.equal(destination.searchParams.get("legacy"), "1");
  assert.equal(destination.hash, "#booking-status");

  const legacyPage = await page.goto(legacyReturn.toString());

  await page.waitForURL(destination.toString());
  assert.equal(legacyPage?.headers()["referrer-policy"], "strict-origin");
  await receipt
    .getByRole("heading", {
      name: /Checking your payment|Waiting for payment confirmation/,
    })
    .waitFor();
  assert.equal(await availability.count(), 0);
  assert.equal(await receipt.getByRole("heading", { name: "Booking confirmed" }).count(), 0);
  assert.ok(await receipt.getByRole("link", { name: "Email me for help" }).isVisible());

  await changeBookingFixture({
    paid: true,
    loseEmailMarkerAcknowledgement: !phone,
    ...(phone && {
      busy: [
        {
          start: startsAt,
          end: new Date(Date.parse(startsAt) + 25 * 60_000).toISOString(),
        },
      ],
    }),
  });
  await receipt.getByRole("heading", { name: "Payment received" }).waitFor();
  assert.deepEqual((await readBookingFixture()).writes, []);
  assert.equal((await deliverCheckout()).status, 204);
  assert.equal((await deliverCheckout()).status, 204);

  const legacySettlement = await readBookingFixture();

  assert.deepEqual(legacySettlement.writes, phone ? [] : ["create", "add-guest-without-email"]);
  assert.equal(legacySettlement.messages.length, phone ? 1 : 2);
  assert.equal(legacySettlement.refunds, phone ? 1 : 0);
  assert.equal(legacySettlement.airtableRequests, 0);
  assert.equal(legacySettlement.settlement.bookingPurpose, undefined);
  const [legacyReceipt, legacyInvitation] = legacySettlement.messages;

  assert.match(legacyReceipt.subject, /^Payment received/);
  assert.deepEqual(legacyReceipt.to, [legacyEmail]);
  assert.match(legacyReceipt.html, /logo-dark\.png/);
  assert.equal(legacyReceipt.attachments, undefined);

  if (!phone) {
    const [event] = legacySettlement.events;

    assert.equal(event.visibility, "private");
    assert.deepEqual(event.attendees, [{ email: legacyEmail }]);
    assert.equal(event.hangoutLink, "https://meet.google.com/fixture");
    assert.equal(Date.parse(event.end.dateTime) - Date.parse(event.start.dateTime), 25 * 60_000);
    assert.match(legacyInvitation.subject, /^Booking confirmed/);
    assert.deepEqual(legacyInvitation.to, [legacyEmail]);
    const [attachment] = legacyInvitation.attachments;

    assert.equal(attachment.content_type, "text/calendar; method=REQUEST; charset=UTF-8");
    const ics = Buffer.from(attachment.content, "base64").toString().replaceAll("\r\n ", "");

    assert.ok(ics.includes("UID:" + event.iCalUID));
    assert.ok(ics.includes(event.hangoutLink));
  }

  await receipt
    .getByRole("heading", {
      name: phone ? "Payment refunded" : "Booking confirmed",
    })
    .waitFor();
  assert.equal(await receipt.getByRole("heading", { name: "Assessment booked" }).count(), 0);
}
