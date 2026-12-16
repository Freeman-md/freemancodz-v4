import assert from "node:assert/strict";
import test from "node:test";
import { publicBookingIdentity } from "@/app/services/_lib/public-booking-identity";
import { shoppingBookingSchema } from "@/contracts/shopping-assistant-booking.contract";
import { getLocalAssessmentOrigin } from "@/infrastructure/config/env";
import { input, ip } from "./booking-fixture-data";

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
