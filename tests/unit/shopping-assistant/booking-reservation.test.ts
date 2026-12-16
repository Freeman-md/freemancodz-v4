import assert from "node:assert/strict";
import test from "node:test";
import { input, ip, returnUrl } from "./booking-fixture-data";
import { fixture } from "./booking-fixture";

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
