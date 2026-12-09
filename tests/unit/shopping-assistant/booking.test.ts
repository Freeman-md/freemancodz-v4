import assert from "node:assert/strict";
import test from "node:test";
import { publicBookingIdentity } from "@/app/services/shopping-assistant/_lib/request-identity";
import { shoppingBookingSchema } from "@/contracts/shopping-assistant-booking.contract";
import { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import { ShoppingAssistantBookingService } from "@/modules/shopping-assistant";
import { WalkthroughBookingService } from "@/modules/walkthrough-booking";

const input = {
  attemptId: "00000000-0000-4000-8000-000000000001",
  startsAt: "2026-12-09T12:00:00.000Z",
  name: "Test Shopper",
  email: "visitor@example.test",
};

const ip = "192.0.2.1";

function fixture() {
  const events = new Map<string, CalendarEvent>();

  const writes: string[] = [];

  const counts = new Map<string, number>();

  const faults = {
    guardUnavailable: false,
    lostInsert: false,
    lostInvite: false,
    delayedMeet: false,
    staleSlot: false,
  };

  const calendar = new WalkthroughBookingService(
    new CalendarAvailabilityService(
      {
        async getBusyPeriods() {
          return faults.staleSlot
            ? [{ start: new Date(input.startsAt), end: new Date("2026-12-09T12:30:00Z") }]
            : [];
        },
      },
      () => new Date("2026-12-09T09:00:00Z"),
    ),
    {
      async getEvent(id) {
        const event = events.get(id);

        return event ? { ...event, meetReady: !faults.delayedMeet } : null;
      },
      async createEvent(request) {
        if (events.has(request.id)) {
          throw new Error("Already exists");
        }

        assert.equal(request.title, "Shopping Assistant walkthrough call");
        assert.match(request.privateDescription ?? "", /visitor@example.test/);
        const event = {
          id: request.id,
          etag: "v1",
          bookingKey: request.bookingKey,
          startsAt: request.start.toISOString(),
          guests: [],
          meetReady: !faults.delayedMeet,
        };

        events.set(request.id, event);
        writes.push("reserve");
        if (faults.lostInsert) {
          throw new Error("Lost response");
        }

        return event;
      },
      async inviteGuest(event, email) {
        if (events.get(event.id)?.etag !== event.etag) {
          throw new Error("Stale version");
        }

        const invited = { ...event, guests: [email], etag: "v2" };

        events.set(event.id, invited);
        writes.push("invite");
        if (faults.lostInvite) {
          throw new Error("Lost response");
        }

        return invited;
      },
    },
    async () => {},
  );

  const service = new ShoppingAssistantBookingService(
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
          return { allowed: false, limit: blocked.limit, remaining: 0, resetAt: 1 };
        }

        for (const { key, count } of counters) {
          counts.set(key, count + 1);
        }

        return { allowed: true };
      },
    },
    () => "test-only-proof-key",
  );

  return { service, faults, writes, events, counts };
}

test("public action requires an exact HTTPS origin and a single trusted Vercel IP", () => {
  const good = new Headers({
    host: "example.test",
    origin: "https://example.test",
    "x-vercel-forwarded-for": ip,
  });

  assert.equal(publicBookingIdentity(good, true), ip);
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
  assert.equal((await service.book(input, ip)).status, "slot_taken");
  faults.staleSlot = false;
  counts.set(`shopping-assistant:submission:${ip}`, 5);
  assert.equal((await service.book(input, ip)).status, "denied");
  faults.guardUnavailable = true;
  assert.equal((await service.book(input, ip)).status, "unavailable");
  assert.deepEqual(writes, []);
});

test("availability has its own cap and global or recipient caps prevent new inserts", async () => {
  const { service, counts, writes } = fixture();

  counts.set(`shopping-assistant:availability:${ip}`, 20);
  assert.equal((await service.getSlots(ip)).status, "denied");
  counts.set("shopping-assistant:global:public", 4);
  assert.equal((await service.book(input, ip)).status, "denied");
  counts.delete("shopping-assistant:global:public");
  counts.set("shopping-assistant:recipient:visitor@example.test", 2);
  assert.equal(
    (await service.book({ ...input, email: "VISITOR@example.test" }, ip)).status,
    "denied",
  );
  assert.deepEqual(writes, []);
});

test("the original attempt recovers after lost responses and at new-event caps", async () => {
  const { service, faults, counts, writes, events } = fixture();

  faults.lostInsert = true;
  faults.lostInvite = true;
  faults.delayedMeet = true;
  assert.equal((await service.book(input, ip)).status, "invitation_pending");
  assert.deepEqual(writes, ["reserve"]);
  assert.equal(events.size, 1);
  counts.set("shopping-assistant:global:public", 4);
  counts.set("shopping-assistant:recipient:visitor@example.test", 2);
  assert.equal(
    (await service.book({ ...input, email: "other@example.test" }, ip)).status,
    "invalid_details",
  );
  faults.delayedMeet = false;
  assert.equal((await service.book(input, ip)).status, "confirmed");
  assert.equal((await service.book(input, ip)).status, "confirmed");
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.deepEqual(
    [...events.values()].map((event) => event.guests),
    [[input.email]],
  );
});

test("concurrent matching attempts create one event and invite the guest once", async () => {
  const { service, writes, events } = fixture();

  const results = await Promise.all([service.book(input, ip), service.book(input, ip)]);

  assert.ok(results.every((result) => result.status === "confirmed"));
  assert.deepEqual(writes, ["reserve", "invite"]);
  assert.equal(events.size, 1);
});
