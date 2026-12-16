import assert from "node:assert/strict";
import test from "node:test";
import { WORKFLOW_ASSESSMENT_PRICE_PENCE } from "@/contracts/workflow-assessment.contract";
import {
  input,
  ip,
  returnUrl,
  CHECKOUT_LINK,
  STRIPE_PAYMENT,
  assessmentInput,
  assessmentReturnUrl,
  issuedShoppingCheckout,
} from "./booking-fixture-data";
import { fixture } from "./booking-fixture";

test("paid checkout freezes the price and contact details without reserving the slot", async () => {
  const { service, writes, sessions, payment } = fixture();

  assert.deepEqual(await service.book(input, ip, 500, returnUrl), {
    status: "checkout",
    url: CHECKOUT_LINK,
  });
  assert.equal(sessions[0].amount, 500);
  assert.equal(sessions[0].metadata.startsAt, input.startsAt);
  assert.deepEqual(writes, []);

  await service.completeCheckout("cs_fixture");
  assert.deepEqual(writes, []);

  payment.paid = true;
  await Promise.all([
    service.completeCheckout("cs_fixture"),
    service.completeCheckout("cs_fixture"),
  ]);
  assert.deepEqual(writes, ["reserve", "invite"]);
});

test("a Checkout issued before the Shopping Assistant retirement still settles", async () => {
  const { service, writes, sessions, payment } = fixture();

  sessions.push(issuedShoppingCheckout());
  payment.paid = true;

  await service.completeCheckout("cs_fixture");
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.deepEqual(await service.getReceipt("cs_fixture", ip), {
    status: "confirmed",
  });
});

test("an unbound Checkout cannot reserve or refund a booking", async () => {
  const { service, writes, sessions, payment, refunds } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  sessions[0].metadata.email = "different@example.test";

  await assert.rejects(service.completeCheckout("cs_fixture"), /cannot be verified/);
  assert.deepEqual(writes, []);
  assert.deepEqual(refunds, []);
});

test("a mismatched payment amount cannot reserve or refund a booking", async () => {
  const { service, writes, payment, refunds } = fixture();

  await service.book(input, ip, 500, returnUrl);
  payment.paid = true;
  payment.amount = 501;
  await assert.rejects(service.completeCheckout("cs_fixture"), /payment does not match/);
  assert.deepEqual(writes, []);
  assert.deepEqual(refunds, []);
});

test("an assessment confirms a single £100 booking only after payment and invitation", async () => {
  const { service, payment, sessions, writes, refunds } = fixture("workflow_assessment");

  assert.deepEqual(await service.book(assessmentInput, ip, 500, assessmentReturnUrl), {
    status: "invalid_details",
  });
  assert.equal(sessions.length, 0);
  assert.deepEqual(
    await service.book(assessmentInput, ip, WORKFLOW_ASSESSMENT_PRICE_PENCE, assessmentReturnUrl),
    { status: "checkout", url: CHECKOUT_LINK },
  );
  assert.equal(sessions[0].amount, 10_000);
  assert.equal(sessions[0].metadata.purpose, "workflow_assessment");
  assert.equal(sessions[0].metadata.businessName, assessmentInput.businessName);
  assert.deepEqual(await service.getReceipt("cs_fixture", ip), {
    status: "checking",
  });
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(writes, []);

  payment.paid = true;
  assert.deepEqual(await service.getReceipt("cs_fixture", ip), {
    status: "payment_received",
  });
  await service.completeCheckout("cs_fixture");
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.deepEqual(refunds, []);
  assert.deepEqual(await service.getReceipt("cs_fixture", ip), {
    status: "confirmed",
    startsAt: input.startsAt,
  });
});

test("assessment fulfilment verifies the purpose, currency, amount and business details", async () => {
  const { service, payment, sessions, writes } = fixture("workflow_assessment");

  await service.book(assessmentInput, ip, WORKFLOW_ASSESSMENT_PRICE_PENCE, assessmentReturnUrl);
  payment.paid = true;
  const { metadata } = sessions[0];

  sessions[0].metadata = { ...metadata, purpose: "shopping_walkthrough" };
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(await service.getReceipt("cs_fixture", ip), {
    status: "unavailable",
  });

  sessions[0].metadata = {
    ...metadata,
    businessDescription: "A different brief.",
  };
  await assert.rejects(service.completeCheckout("cs_fixture"), /cannot be verified/);
  sessions[0].metadata = metadata;

  payment.amount = 500;
  await assert.rejects(service.completeCheckout("cs_fixture"), /does not match/);
  payment.amount = WORKFLOW_ASSESSMENT_PRICE_PENCE;
  payment.currency = "usd";
  await assert.rejects(service.completeCheckout("cs_fixture"), /does not match/);
  assert.deepEqual(writes, []);
});

test("an assessment returns a full refund if another booking takes the selected hour", async () => {
  const { service, faults, writes, payment, refunds } = fixture("workflow_assessment");

  await service.book(assessmentInput, ip, WORKFLOW_ASSESSMENT_PRICE_PENCE, assessmentReturnUrl);
  payment.paid = true;
  faults.staleSlot = true;
  await service.completeCheckout("cs_fixture");
  await service.completeCheckout("cs_fixture");
  assert.deepEqual(refunds, [STRIPE_PAYMENT]);
  assert.deepEqual(writes, []);
  assert.deepEqual(await service.getReceipt("cs_fixture", ip), {
    status: "refunded",
  });
});
