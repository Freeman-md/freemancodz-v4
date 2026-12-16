import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import test from "node:test";
import { publicBookingIdentity } from "@/app/services/_lib/public-booking-identity";
import { shoppingBookingSchema } from "@/contracts/shopping-assistant-booking.contract";
import {
  WORKFLOW_ASSESSMENT_PRICE_PENCE,
  WORKFLOW_ASSESSMENT_TITLE,
  workflowAssessmentBookingSchema,
} from "@/contracts/workflow-assessment.contract";
import { getLocalAssessmentOrigin } from "@/infrastructure/config/env";
import { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import type { ResendEmailInput } from "@/infrastructure/resend/client";
import type { WalkthroughEmailKind, WalkthroughEmailState } from "@/infrastructure/stripe/client";
import {
  walkthroughBookingEmail,
  walkthroughPaymentEmail,
} from "@/modules/notification/email/walkthrough";
import { ShoppingWalkthroughEmailDelivery } from "@/modules/shopping-assistant/email-delivery";
import { BOOKING_SCHEDULE, WalkthroughBookingService } from "@/modules/walkthrough-booking";
import { CalendarCheckoutBookingService } from "@/modules/walkthrough-booking/checkout-service";

const input = {
  attemptId: "00000000-0000-4000-8000-000000000001",
  startsAt: "2026-12-09T12:00:00.000Z",
  name: "Test Shopper",
  email: "visitor@example.test",
};

const ip = "192.0.2.1";

const returnUrl = "https://portfolio.example.test/services/shopping-assistant";

const CHECKOUT_LINK = "https://checkout.stripe.com/c/pay/fixture";

const STRIPE_PAYMENT = "pi_fixture";

const CHECKOUT_PROOF_FIXTURE = "test-only-proof-key";

const assessmentInput = workflowAssessmentBookingSchema.parse({
  ...input,
  businessName: "Fixture business",
  website: "https://fixture.example.test",
  industry: "Design",
  businessDescription: "A design studio with a small operations team.",
  challenge: "Client briefs arrive in different places.",
});

const assessmentReturnUrl = "https://portfolio.example.test/services/assessment/book";

function issuedShoppingCheckout(delivery?: "resend-v1") {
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

function fixture(
  purpose: "shopping_walkthrough" | "workflow_assessment" = "shopping_walkthrough",
  branded = false,
) {
  const events = new Map<string, CalendarEvent>();

  const cancelled = new Set<string>();

  const fulfilled = new Set<string>();

  const writes: string[] = [];

  const attempts: string[] = [];

  const sessions: {
    attemptId: string;
    amount: number;
    metadata: Record<string, string>;
  }[] = branded ? [issuedShoppingCheckout("resend-v1")] : [];

  const refunds: string[] = [];

  let now = Date.parse("2026-12-09T09:00:00Z");

  const payment = {
    paid: false,
    refunded: false,
    fullRefundPending: false,
    refundRequested: false,
    amount: purpose === "workflow_assessment" ? WORKFLOW_ASSESSMENT_PRICE_PENCE : 500,
    currency: "gbp",
  };

  const diagnostics: unknown[] = [];

  const counts = new Map<string, number>();

  const emails: Record<WalkthroughEmailKind, WalkthroughEmailState> = {
    payment: { attempt: undefined, sent: false },
    booking: { attempt: undefined, sent: false },
  };

  const messages = new Map<string, ResendEmailInput>();

  const paymentCreatedAt = now / 1000;

  const emailDelivery = new ShoppingWalkthroughEmailDelivery(
    {
      async send(message) {
        const sent = messages.get(message.idempotencyKey);

        if (sent) {
          assert.deepEqual(sent, message);
        } else {
          messages.set(message.idempotencyKey, message);
        }

        if (faults.losePaymentEmail && message.idempotencyKey.endsWith("/payment")) {
          faults.losePaymentEmail = false;
          throw new Error("Lost Resend acknowledgement");
        }
      },
    },
    {
      async recordWalkthroughEmail(_intent, kind, update) {
        if ("attempt" in update) {
          assert.ok(!emails[kind].attempt || emails[kind].attempt === update.attempt);
        }

        Object.assign(emails[kind], update);
      },
    },
    () => {
      if (faults.senderUnavailable) {
        throw new Error("Missing email configuration");
      }

      return { from: "test@example.test", replyTo: "test@example.test" };
    },
    { payment: walkthroughPaymentEmail, booking: walkthroughBookingEmail },
    { error: (event, context) => diagnostics.push({ event, context }) },
    () => now,
  );

  const faults = {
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

  const calendar = new WalkthroughBookingService(
    new CalendarAvailabilityService(
      {
        async getBusyPeriods() {
          return faults.staleSlot
            ? [
                {
                  start: new Date(input.startsAt),
                  end: new Date("2026-12-09T12:30:00Z"),
                },
              ]
            : [];
        },
      },
      () => new Date("2026-12-09T09:00:00Z"),
    ),
    {
      async getEvent(id) {
        const event = events.get(id);

        if (event && faults.transientRead) {
          faults.transientRead = false;
          throw new Error("Temporary Calendar read failure");
        }

        return event ? { ...event, meetReady: !faults.delayedMeet } : null;
      },
      async createEvent(request) {
        if (events.has(request.id)) {
          throw new Error("Already exists");
        }

        if (purpose === "workflow_assessment") {
          assert.equal(request.title, WORKFLOW_ASSESSMENT_TITLE);
          assert.match(request.privateDescription ?? "", /example of something you do repeatedly/);
          assert.doesNotMatch(
            request.privateDescription ?? "",
            /visitor@example.test|Fixture business/,
          );
          assert.equal(request.end.getTime() - request.start.getTime(), 60 * 60_000);
        } else {
          assert.equal(request.title, "Shopping Assistant walkthrough call");
          assert.match(request.privateDescription ?? "", /visitor@example.test/);
        }

        const event = {
          id: request.id,
          etag: "v1",
          bookingKey: request.bookingKey,
          startsAt: request.start.toISOString(),
          guests: [],
          meetReady: !faults.delayedMeet,
          invitation: {
            meetUrl: "https://meet.google.com/abc-defg-hij",
            endsAt: request.end.toISOString(),
            uid: request.id + "@google.com",
            organizer: "organizer@example.test",
            sequence: 0,
            timestamp: "2026-12-09T09:00:00Z",
          },
        };

        events.set(request.id, event);
        writes.push("reserve");
        if (faults.lostInsert) {
          throw new Error("Lost response");
        }

        return event;
      },
      async inviteGuest(event, email, notifyGuest = true) {
        attempts.push(event.etag);
        if (faults.versionConflict) {
          faults.versionConflict = false;
          events.set(event.id, {
            ...event,
            etag: "conference-version",
            guests: faults.addOtherGuest ? ["other@example.test"] : [],
          });
        }

        if (events.get(event.id)?.etag !== event.etag) {
          return { status: "version_conflict", httpStatus: 412 };
        }

        if (faults.transientUpdate || faults.alwaysTransient) {
          faults.transientUpdate = false;
          faults.transientRead = true;

          return { status: "transient_failure", httpStatus: 503 };
        }

        const invited = { ...event, guests: [email], etag: "v2" };

        events.set(event.id, invited);
        writes.push(notifyGuest ? "invite" : "add-guest-without-email");
        if (faults.lostInvite) {
          if (faults.removeGuestAfterInvite) {
            events.set(event.id, {
              ...invited,
              guests: [],
              etag: "organiser-version",
            });
          }

          throw new Error("Lost response");
        }

        return { status: "updated", event: invited };
      },
    },
    { info: (event, context) => diagnostics.push({ event, context }) },
    async () => {},
    purpose === "workflow_assessment" ? { ...BOOKING_SCHEDULE, durationMinutes: 60 } : undefined,
  );

  const service = new CalendarCheckoutBookingService(
    calendar,
    {
      async consumeTogether(checks) {
        if (faults.guardUnavailable) {
          throw new Error("Storage unavailable");
        }

        const counters = checks.map(({ scope, identifier, rules: [rule] }) => {
          const key = `${scope}:${identifier}`;

          return { key, count: counts.get(key) ?? 0, limit: rule.limit };
        });

        const blocked = counters.find(({ count, limit }) => count >= limit);

        if (blocked) {
          return {
            allowed: false,
            limit: blocked.limit,
            remaining: 0,
            resetAt: 1,
          };
        }

        for (const { key, count } of counters) {
          counts.set(key, count + 1);
        }

        return { allowed: true };
      },
    },
    () => CHECKOUT_PROOF_FIXTURE,
    {
      async create(request) {
        sessions.push(request);

        return CHECKOUT_LINK;
      },
      async readPayment(id) {
        return {
          ...payment,
          matchesMode: true,
          expired: false,
          emails: structuredClone(emails),
          paymentCreatedAt,
          receiptUrl: "https://pay.stripe.com/receipts/fixture",
          id,
          metadata: sessions[id.endsWith("next") ? 1 : 0]?.metadata ?? null,
          paymentIntent: id.endsWith("next") ? STRIPE_PAYMENT + "_next" : STRIPE_PAYMENT,
          fulfilled: fulfilled.has(id.endsWith("next") ? STRIPE_PAYMENT + "_next" : STRIPE_PAYMENT),
        };
      },
      async readFullRefundStatus() {
        return payment.refunded ? "succeeded" : payment.fullRefundPending ? "pending" : null;
      },
      async markFulfilled(paymentIntent) {
        fulfilled.add(paymentIntent);
      },
      async refund(id) {
        refunds.push(id);
        payment.refunded = true;
      },
    },
    {
      async inspectEvent(id) {
        if (cancelled.has(id)) {
          return { status: "cancelled" };
        }

        const event = events.get(id);

        return event
          ? {
              status: "found",
              event: { ...event, meetReady: !faults.delayedMeet },
            }
          : { status: "missing" };
      },
    },
    () => now,
    purpose,
    branded ? emailDelivery : undefined,
  );

  return {
    service,
    faults,
    writes,
    events,
    counts,
    attempts,
    diagnostics,
    sessions,
    cancelled,
    refunds,
    payment,
    messages,
    emails,
    setNow(value: string) {
      now = Date.parse(value);
    },
  };
}

test("public action requires an exact HTTPS origin and a single trusted Vercel IP", () => {
  const good = new Headers({
    host: "example.test",
    origin: "https://example.test",
    "x-vercel-forwarded-for": ip,
  });

  assert.deepEqual(publicBookingIdentity(good, true), {
    origin: "https://example.test",
    ip,
  });
  assert.equal(publicBookingIdentity(good, false), null);
  for (const changes of [
    { origin: "" },
    { origin: "https://different.test" },
    { origin: "http://example.test" },
    { "x-vercel-forwarded-for": "" },
    { "x-vercel-forwarded-for": "fe80::1%fixture" },
    { "x-vercel-forwarded-for": "192.0.2.1, 192.0.2.2" },
  ]) {
    const headers = new Headers(good);

    for (const [name, value] of Object.entries(changes)) {
      headers.set(name, value ?? "");
    }

    assert.equal(publicBookingIdentity(headers, true), null);
  }
});

test("local assessment only trusts its configured loopback origin and fixed rate-limit identity", () => {
  const local = new URL("https://127.0.0.1:3443");

  const exact = new Headers({ host: local.host, origin: local.origin });

  assert.deepEqual(publicBookingIdentity(exact, false, local), {
    origin: local.origin,
    ip: "127.0.0.1",
  });
  assert.equal(publicBookingIdentity(exact, true, local), null);

  const forwarded = new Headers(exact);

  forwarded.set("x-vercel-forwarded-for", ip);
  assert.deepEqual(publicBookingIdentity(forwarded, false, local), {
    origin: local.origin,
    ip: "127.0.0.1",
  });
  assert.equal(publicBookingIdentity(forwarded, false), null);

  forwarded.set("x-forwarded-host", local.host);
  forwarded.set("host", "untrusted.example.test");
  assert.equal(publicBookingIdentity(forwarded, false, local), null);

  const noOrigin = new Headers(exact);

  noOrigin.delete("origin");
  assert.equal(publicBookingIdentity(noOrigin, false, local), null);
  assert.equal(
    publicBookingIdentity(
      new Headers({ host: local.host, origin: "http://" + local.host }),
      false,
      local,
    ),
    null,
  );
});

test("loopback assessment opt-in requires development outside Vercel and test Stripe settings", (t) => {
  const originalEnvironment = process.env;

  const defaults = {
    NODE_ENV: "development" as const,
    LOCAL_ASSESSMENT_ORIGIN: "https://127.0.0.1:3443",
    STRIPE_SECRET_KEY: "sk_test_fixture_only",
    STRIPE_WEBHOOK_SECRET: "whsec_fixture_only",
  };

  t.after(() => {
    process.env = originalEnvironment;
  });
  process.env = defaults;
  assert.equal(getLocalAssessmentOrigin()?.origin, defaults.LOCAL_ASSESSMENT_ORIGIN);

  for (const change of [
    { NODE_ENV: "production" as const },
    { VERCEL: "1" },
    { VERCEL_ENV: "preview" },
    { VERCEL_ENV: "development" },
    { LOCAL_ASSESSMENT_ORIGIN: "" },
    { LOCAL_ASSESSMENT_ORIGIN: "https://public.example.test:3443" },
    { LOCAL_ASSESSMENT_ORIGIN: "https://127.0.0.1" },
    { LOCAL_ASSESSMENT_ORIGIN: "https://127.0.0.1:3443/services" },
    { LOCAL_ASSESSMENT_ORIGIN: "https://127.0.0.1:0" },
    { LOCAL_ASSESSMENT_ORIGIN: "http://127.0.0.1:3443" },
    { STRIPE_SECRET_KEY: "sk_live_fixture_only" },
    { STRIPE_WEBHOOK_SECRET: "" },
  ]) {
    process.env = { ...defaults, ...change };
    assert.equal(getLocalAssessmentOrigin(), null);
  }
});

test("public booking accepts only valid name, email, UTC slot and attempt ID", () => {
  assert.deepEqual(shoppingBookingSchema.parse(input), input);
  for (const change of [
    { name: " " },
    { email: "bad" },
    { startsAt: "2026-12-09T12:00:00+00:00" },
    { attemptId: "wrong" },
    { note: "not collected" },
  ]) {
    assert.equal(shoppingBookingSchema.safeParse({ ...input, ...change }).success, false);
  }
});

test("stale slot, denied IP and unavailable guard produce no Calendar writes", async () => {
  const { service, faults, writes, counts } = fixture();

  faults.staleSlot = true;
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "slot_taken");
  faults.staleSlot = false;
  counts.set(`shopping-assistant:submission:${ip}`, 5);
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "denied");
  faults.guardUnavailable = true;
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "unavailable");
  assert.deepEqual(writes, []);
});

test("availability has its own cap and global or recipient caps prevent new inserts", async () => {
  const { service, counts, writes } = fixture();

  counts.set(`shopping-assistant:availability:${ip}`, 20);
  assert.equal((await service.getSlots(ip, false)).status, "denied");
  counts.set("shopping-assistant:global:public", 4);
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "denied");
  counts.delete("shopping-assistant:global:public");
  counts.set("shopping-assistant:recipient:visitor@example.test", 2);
  assert.equal(
    (await service.book({ ...input, email: "VISITOR@example.test" }, ip, 0, returnUrl)).status,
    "denied",
  );
  assert.deepEqual(writes, []);
});

test("the original attempt recovers after lost responses and at new-event caps", async () => {
  const { service, faults, counts, writes, events } = fixture();

  faults.lostInsert = true;
  faults.lostInvite = true;
  faults.delayedMeet = true;
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "invitation_pending");
  assert.deepEqual(writes, ["reserve"]);
  assert.equal(events.size, 1);
  counts.set("shopping-assistant:global:public", 4);
  counts.set("shopping-assistant:recipient:visitor@example.test", 2);
  assert.equal(
    (await service.book({ ...input, email: "other@example.test" }, ip, 0, returnUrl)).status,
    "invalid_details",
  );
  faults.delayedMeet = false;
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "confirmed");
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "confirmed");
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.deepEqual(
    [...events.values()].map((event) => event.guests),
    [[input.email]],
  );
});

test("concurrent matching attempts create one event and invite the guest once", async () => {
  const { service, writes, events } = fixture();

  const results = await Promise.all([
    service.book(input, ip, 0, returnUrl),
    service.book(input, ip, 0, returnUrl),
  ]);

  assert.ok(results.every((result) => result.status === "confirmed"));
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.equal(events.size, 1);
});

test("a stale Calendar version is reconciled and the same event is invited once", async () => {
  const { service, faults, attempts, writes, diagnostics } = fixture();

  faults.versionConflict = true;
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "confirmed");
  assert.deepEqual(attempts, ["v1", "conference-version"]);
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.deepEqual(diagnostics, [
    {
      event: "walkthrough.invitation_update",
      context: { reason: "version_conflict", httpStatus: 412 },
    },
  ]);
});

test("a fresh version with a different guest is never overwritten", async () => {
  const { service, faults, attempts, writes } = fixture();

  faults.versionConflict = true;
  faults.addOtherGuest = true;
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "invitation_pending");
  assert.deepEqual(attempts, ["v1"]);
  assert.deepEqual(writes, ["reserve"]);
});

test("a lost invite response does not overwrite a newer organiser edit", async () => {
  const { service, faults, attempts, writes, events } = fixture();

  faults.lostInvite = true;
  faults.removeGuestAfterInvite = true;

  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "invitation_pending");
  assert.deepEqual(attempts, ["v1"]);
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.deepEqual(
    [...events.values()].map(({ etag, guests }) => ({ etag, guests })),
    [{ etag: "organiser-version", guests: [] }],
  );
});

test("a transient patch and read failure recover within the same booking request", async () => {
  const { service, faults, attempts, writes } = fixture();

  faults.transientUpdate = true;
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "confirmed");
  assert.equal(attempts.length, 2);
  assert.deepEqual(writes, ["reserve", "invite"]);
});

test("persistent invitation failures stop after two conditional attempts", async () => {
  const { service, faults, attempts, writes } = fixture();

  faults.alwaysTransient = true;
  assert.equal((await service.book(input, ip, 0, returnUrl)).status, "invitation_pending");
  assert.equal(attempts.length, 2);
  assert.deepEqual(writes, ["reserve"]);
});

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
