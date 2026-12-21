import assert from "node:assert/strict";
import test from "node:test";
import { workflowReviewBookingSchema } from "@/contracts/workflow-review.contract";
import { parseEvent } from "@/infrastructure/google-calendar/schema";
import { input, makeFixture } from "./workflow-review-fixture";

test("review validates only booking fields and applies the current 30-minute schedule and notice", async () => {
  const { review, flags, time, counters } = makeFixture();

  assert.equal(
    workflowReviewBookingSchema.safeParse({ ...input, note: "unapproved intake" }).success,
    false,
  );
  assert.equal(
    workflowReviewBookingSchema.safeParse({ ...input, email: "invalid" }).success,
    false,
  );

  time.now = Date.parse("2026-12-09T11:15:00Z");
  const slots = await review.getSlots("fixture");

  assert.equal(slots.status, "available");
  if (slots.status === "available") {
    assert.equal(slots.durationMinutes, 30);
    assert.deepEqual(slots.days[0].starts, [
      "2026-12-09T12:30:00.000Z",
      "2026-12-09T13:00:00.000Z",
      "2026-12-09T13:30:00.000Z",
    ]);
  }

  assert.equal((await review.book(input, "fixture")).status, "slot_taken");
  flags.busy = true;
  assert.equal(
    (await review.book({ ...input, startsAt: "2026-12-09T12:30:00Z" }, "fixture")).status,
    "slot_taken",
  );

  flags.deny = true;
  assert.equal((await review.book(input, "fixture")).status, "denied");
  assert.equal((await review.getSlots("fixture")).status, "denied");
  assert.equal(counters.creates, 0);
});

test("simultaneous review attempts reconcile to one slot and one invitation", async () => {
  const { review, events, counters, flags } = makeFixture();

  flags.loseInsert = true;
  flags.loseInvite = true;
  const other = {
    ...input,
    email: "other@example.test",
    attemptId: "00000000-0000-4000-8000-000000000036",
  };

  const results = await Promise.all([
    review.book(input, "fixture"),
    review.book(other, "fixture-2"),
  ]);

  assert.deepEqual(results.map(({ status }) => status).sort(), ["confirmed", "slot_taken"]);
  const [event] = events.values();

  const winner = event.guests.includes(input.email) ? input : other;

  const loser = winner === input ? other : input;

  const beforeRetry = counters.newChecks;

  assert.equal((await review.book(winner, "fixture")).status, "confirmed");
  assert.equal((await review.book(loser, "fixture")).status, "slot_taken");
  assert.equal(counters.newChecks, beforeRetry);
  assert.equal(counters.creates, 1);
  assert.equal(counters.invites, 1);
});

test("pending Meet resolves through the same review event without another invite", async () => {
  const { review, counters, flags } = makeFixture();

  flags.meetReady = false;
  assert.equal((await review.book(input, "fixture")).status, "invitation_pending");
  assert.equal(counters.creates, 1);
  assert.equal(counters.invites, 0);

  flags.meetReady = true;
  assert.equal((await review.book(input, "fixture")).status, "confirmed");
  assert.equal(counters.creates, 1);
  assert.equal(counters.invites, 1);
});

test("an uncertain insert with unreadable Calendar keeps the same attempt pending", async () => {
  const { review, counters, flags } = makeFixture();

  flags.loseInsert = true;
  flags.unreadableEvent = true;
  assert.equal((await review.book(input, "fixture")).status, "booking_pending");
  assert.equal(counters.creates, 1);
  assert.equal(counters.invites, 0);

  assert.equal((await review.book(input, "fixture")).status, "confirmed");
  assert.equal(counters.creates, 1);
  assert.equal(counters.invites, 1);
  assert.equal(counters.newChecks, 1);
});

test("confirmed Calendar conferences require a Google Meet URL", () => {
  const event = {
    id: "review-fixture",
    etag: "v1",
    start: { dateTime: input.startsAt },
  };

  assert.equal(
    parseEvent({ ...event, hangoutLink: "https://example.test/meeting" }).meetReady,
    false,
  );
  assert.equal(
    parseEvent({
      ...event,
      conferenceData: {
        entryPoints: [{ entryPointType: "video", uri: "https://example.test/meeting" }],
      },
    }).meetReady,
    false,
  );
  assert.equal(
    parseEvent({
      ...event,
      conferenceData: {
        entryPoints: [{ entryPointType: "video", uri: "https://meet.google.com/abc-defg-hij" }],
      },
    }).meetReady,
    true,
  );
  assert.equal(
    parseEvent({ ...event, hangoutLink: "https://meet.google.com/abc-defg-hij" }).meetReady,
    true,
  );
});
