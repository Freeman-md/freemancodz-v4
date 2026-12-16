import assert from "node:assert/strict";
import test from "node:test";
import { input, ip, returnUrl, STRIPE_PAYMENT } from "./booking-fixture-data";
import { fixture } from "./booking-fixture";

test("a paid slot that has been taken is refunded once and cannot later book", async () => {
  const { service, faults, writes, payment, refunds } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  faults.staleSlot = true;

  await service.completeCheckout("cs_fixture");
  faults.staleSlot = false;
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(refunds, [STRIPE_PAYMENT]);
  assert.deepEqual(writes, []);
});

test("a paid booking retries the invitation on the same Calendar event", async () => {
  const { service, faults, writes, payment, refunds } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  faults.delayedMeet = true;
  await assert.rejects(service.completeCheckout("cs_fixture"), /has not settled/);
  assert.deepEqual(writes, ["reserve"]);

  faults.delayedMeet = false;
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.deepEqual(refunds, []);
});

test("a moved appointment can be replayed while a new visitor books the vacated time", async () => {
  const { service, events, writes, payment, refunds } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  await service.completeCheckout("cs_fixture");

  const [first] = events.values();

  events.set(first.id, { ...first, startsAt: "2026-12-09T13:00:00.000Z" });
  assert.equal(
    (
      await service.book(
        { ...input, attemptId: "00000000-0000-4000-8000-000000000002" },
        ip,
        500,
        returnUrl,
      )
    ).status,
    "checkout",
  );

  await service.completeCheckout("cs_fixture_next");
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(writes, ["reserve", "invite", "reserve", "invite"]);
  assert.deepEqual(refunds, []);
});

test("a paid event without an invitation stops sending when the selected time has passed", async () => {
  const { service, faults, writes, payment, setNow } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  faults.delayedMeet = true;
  await assert.rejects(service.completeCheckout("cs_fixture"), /has not settled/);
  assert.deepEqual(writes, ["reserve"]);
  setNow(input.startsAt);
  faults.delayedMeet = false;
  await assert.rejects(service.completeCheckout("cs_fixture"), /has not settled/);
  assert.deepEqual(writes, ["reserve"]);
});

test("a fulfilled payment cannot recreate or automatically refund a cancelled event", async () => {
  const { service, events, writes, payment, refunds, cancelled } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  await service.completeCheckout("cs_fixture");

  const [eventId] = events.keys();

  cancelled.add(eventId);
  events.delete(eventId);
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.deepEqual(refunds, []);

  assert.equal(
    (
      await service.book(
        { ...input, attemptId: "00000000-0000-4000-8000-000000000002" },
        ip,
        500,
        returnUrl,
      )
    ).status,
    "checkout",
  );
});

test("a cancelled uninvited paid event is refunded without reserving a successor", async () => {
  const { service, events, writes, payment, refunds, cancelled, faults } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  faults.delayedMeet = true;
  await assert.rejects(service.completeCheckout("cs_fixture"), /has not settled/);

  const [eventId] = events.keys();

  cancelled.add(eventId);
  events.delete(eventId);
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(writes, ["reserve"]);
  assert.deepEqual(refunds, [STRIPE_PAYMENT]);
});

test("an already-requested refund is reconciled even if invitation completion was also recorded", async () => {
  const { service, writes, payment, refunds } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  await service.completeCheckout("cs_fixture");

  payment.refundRequested = true;
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(refunds, [STRIPE_PAYMENT]);
  assert.deepEqual(writes, ["reserve", "invite"]);
});

test("the return page can verify payment and invitation without doing any fulfillment", async () => {
  const { service, writes, payment, refunds, counts } = fixture();

  await service.book(input, ip, 500, returnUrl);
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "checking");
  payment.paid = true;
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "payment_received");
  assert.deepEqual(writes, []);

  await service.completeCheckout("cs_fixture");
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "confirmed");
  assert.deepEqual(writes, ["reserve", "invite"]);

  payment.fullRefundPending = true;
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "refund_pending");
  payment.fullRefundPending = false;

  payment.refundRequested = true;
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "refund_pending");
  assert.deepEqual(refunds, []);

  payment.refunded = true;
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "refunded");
  counts.set(`shopping-assistant:checkout-status:${ip}`, 30);
  assert.equal(await service.getCheckoutStatus("cs_fixture", ip), "unavailable");
  assert.deepEqual(writes, ["reserve", "invite"]);
});
