import assert from "node:assert/strict";
import test from "node:test";
import { BOOKING_INPUT, bookingFixture } from "./booking-fixture";

test("saves the submitted details against the prospect before inviting the guest", async () => {
  const { service, writes, getCall, getEvent } = bookingFixture();

  assert.deepEqual(await service.bookCall(BOOKING_INPUT), {
    status: "confirmed",
    startsAt: BOOKING_INPUT.startsAt,
  });
  assert.deepEqual(writes, ["create event", "save call", "invite guest"]);
  assert.deepEqual(getCall(), {
    eventId: getEvent()?.id,
    prospectId: "recFixture",
    startsAt: BOOKING_INPUT.startsAt,
    name: BOOKING_INPUT.name,
    email: BOOKING_INPUT.email,
    note: BOOKING_INPUT.note,
  });
  assert.equal((await service.bookCall(BOOKING_INPUT)).status, "confirmed");
  assert.deepEqual(writes, ["create event", "save call", "invite guest"]);
});

test("Calendar drops the booked slot and keeps its adjacent 12:30 slot", async () => {
  const { service } = bookingFixture();

  const first = await service.getSlots(BOOKING_INPUT.uuid);

  assert.equal(first.status, "available");
  assert.equal(first.days[0].starts[0], BOOKING_INPUT.startsAt);
  await service.bookCall(BOOKING_INPUT);
  const updated = await service.getSlots(BOOKING_INPUT.uuid);

  assert.equal(updated.status, "available");
  assert.deepEqual(updated.days[0].starts, [
    "2026-11-30T12:30:00.000Z",
    "2026-11-30T13:00:00.000Z",
    "2026-11-30T13:30:00.000Z",
  ]);
});

test("rejects a stale slot and a revoked invite before any booking write", async () => {
  const { service, writes, faults } = bookingFixture();

  faults.slotTaken = true;
  assert.equal((await service.bookCall(BOOKING_INPUT)).status, "slot_taken");
  faults.inviteInvalid = true;
  assert.equal((await service.bookCall(BOOKING_INPUT)).status, "invalid_invite");
  assert.equal((await service.getSlots(BOOKING_INPUT.uuid)).status, "invalid_invite");
  assert.deepEqual(writes, []);
});

test("reconciles lost Calendar, Airtable and invitation responses without a second write", async () => {
  const { service, writes, faults } = bookingFixture();

  faults.lostCalendarCreate = true;
  faults.lostAirtableSave = true;
  faults.lostInvitation = true;
  assert.equal((await service.bookCall(BOOKING_INPUT)).status, "confirmed");
  assert.deepEqual(writes, ["create event", "save call", "invite guest"]);
});

test("releases a verified uninvited event after a definitive Airtable rejection", async () => {
  const { service, writes, faults, getEvent } = bookingFixture();

  faults.airtableRejectsSave = true;
  assert.equal((await service.bookCall(BOOKING_INPUT)).status, "booking_failed");
  assert.deepEqual(writes, ["create event", "save call", "delete event"]);
  assert.equal(getEvent(), null);
});

test("keeps the Calendar event when Airtable cannot confirm the write", async () => {
  const { service, writes, faults, getEvent } = bookingFixture();

  faults.airtableUnavailable = true;
  assert.equal((await service.bookCall(BOOKING_INPUT)).status, "booking_pending");
  assert.ok(getEvent());
  faults.airtableUnavailable = false;
  assert.equal((await service.bookCall(BOOKING_INPUT)).status, "confirmed");
  assert.deepEqual(writes, ["create event", "save call", "save call", "invite guest"]);
});

test("resumes a saved call when Meet becomes ready, keeping the saved guest", async () => {
  const { service, writes, waits, faults, getEvent } = bookingFixture();

  faults.meetPending = true;
  assert.equal((await service.bookCall(BOOKING_INPUT)).status, "invitation_pending");
  assert.deepEqual(writes, ["create event", "save call"]);
  assert.deepEqual(waits, [0, 500, 1_500, 3_000]);
  faults.meetPending = false;
  assert.equal(
    (await service.bookCall({ ...BOOKING_INPUT, email: "different@example.test" })).status,
    "confirmed",
  );
  assert.deepEqual(getEvent()?.guests, [BOOKING_INPUT.email]);
  assert.deepEqual(writes, ["create event", "save call", "invite guest"]);
});
