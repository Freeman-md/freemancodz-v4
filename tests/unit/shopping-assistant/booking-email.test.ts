import assert from "node:assert/strict";
import test from "node:test";
import { input, ip, STRIPE_PAYMENT } from "./booking-fixture-data";
import { fixture } from "./booking-fixture";

test("branded checkout sends one receipt and one invitation when concurrent webhooks replay", async () => {
  const { service, writes, sessions, payment, messages, emails } = fixture(
    "shopping_walkthrough",
    true,
  );

  assert.equal(sessions[0].metadata.delivery, "resend-v1");
  await service.completeCheckout("cs_fixture");
  assert.equal(messages.size, 0);

  payment.paid = true;
  await Promise.all([
    service.completeCheckout("cs_fixture"),
    service.completeCheckout("cs_fixture"),
  ]);
  await service.completeCheckout("cs_fixture");

  assert.deepEqual(writes, ["reserve", "add-guest-without-email"]);
  assert.equal(messages.size, 2);
  const [receipt, booking] = [...messages.values()];

  assert.equal(receipt.to, input.email);
  assert.equal(booking.to, input.email);
  assert.match(receipt.text, /£5\.00/);
  assert.match(receipt.html ?? "", /View your receipt/);
  assert.equal(receipt.attachments, undefined);
  assert.match(booking.html ?? "", /Join on Google Meet/);
  assert.match(booking.html ?? "", /logo-dark\.png/);
  assert.equal(booking.attachments?.length, 1);
  const invite = booking.attachments[0];

  assert.equal(invite.content_type, "text/calendar; method=REQUEST; charset=UTF-8");
  const calendarText = Buffer.from(invite.content, "base64").toString().replaceAll("\r\n ", "");

  assert.ok(calendarText.includes("UID:" + sessions[0].metadata.eventId + "@google.com"));
  assert.match(calendarText, /ATTENDEE.*mailto:visitor@example\.test/);
  assert.match(calendarText, /DTSTART:20261209T120000Z/);
  assert.match(calendarText, /https:\/\/meet\.google\.com\/abc-defg-hij/);
  assert.ok(emails.payment.sent && emails.booking.sent);
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "confirmed");
});

test("a lost receipt acknowledgement keeps the reservation and retries the same email", async () => {
  const { service, writes, payment, messages, faults, emails } = fixture(
    "shopping_walkthrough",
    true,
  );

  payment.paid = true;
  faults.losePaymentEmail = true;
  await assert.rejects(service.completeCheckout("cs_fixture"), /payment email is pending/);
  assert.deepEqual(writes, ["reserve", "add-guest-without-email"]);
  assert.equal(messages.size, 1);
  assert.equal(emails.payment.sent, false);
  assert.ok(emails.payment.attempt?.startsWith("resend-v1:"));
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "payment_received");

  await service.completeCheckout("cs_fixture");
  assert.equal(messages.size, 2);
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "confirmed");
});

test("an expired ambiguous receipt is never resent and leaves the reservation available to reconcile", async () => {
  const { service, writes, payment, messages, faults, diagnostics, setNow } = fixture(
    "shopping_walkthrough",
    true,
  );

  payment.paid = true;
  faults.losePaymentEmail = true;
  await assert.rejects(service.completeCheckout("cs_fixture"), /payment email is pending/);

  setNow("2026-12-10T09:00:00Z");
  await assert.rejects(service.completeCheckout("cs_fixture"), /payment email is pending/);
  assert.deepEqual(writes, ["reserve", "add-guest-without-email"]);
  assert.equal(messages.size, 1);
  assert.deepEqual(diagnostics.at(-1), {
    event: "shopping_assistant.email_needs_attention",
    context: { kind: "payment", reason: "send_window_expired" },
  });
});

test("missing Meet details delay the branded booking email and a taken slot sends no invite", async () => {
  const first = fixture("shopping_walkthrough", true);

  first.payment.paid = true;
  first.faults.delayedMeet = true;
  await assert.rejects(first.service.completeCheckout("cs_fixture"), /has not settled/);
  assert.deepEqual(first.writes, ["reserve"]);
  assert.equal(first.messages.size, 1);

  first.faults.delayedMeet = false;
  await first.service.completeCheckout("cs_fixture");
  assert.equal(first.messages.size, 2);

  const second = fixture("shopping_walkthrough", true);

  second.payment.paid = true;
  second.faults.staleSlot = true;
  await second.service.completeCheckout("cs_fixture");
  assert.equal(second.messages.size, 1);
  assert.deepEqual(second.refunds, [STRIPE_PAYMENT]);
  assert.deepEqual(second.writes, []);
});

test("a taken slot refunds even if email configuration is unavailable and records the failed receipt", async () => {
  const { service, faults, payment, diagnostics, refunds, messages } = fixture(
    "shopping_walkthrough",
    true,
  );

  payment.paid = true;
  faults.staleSlot = true;
  faults.senderUnavailable = true;
  await service.completeCheckout("cs_fixture");

  assert.deepEqual(refunds, [STRIPE_PAYMENT]);
  assert.equal(messages.size, 0);
  assert.deepEqual(diagnostics, [
    {
      event: "shopping_assistant.email_needs_attention",
      context: { kind: "payment", reason: "sender_unavailable" },
    },
  ]);
});
