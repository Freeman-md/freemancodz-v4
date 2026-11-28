import assert from "node:assert/strict";
import test from "node:test";
import { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import { BOOKING_SCHEDULE } from "@/modules/study-abroad/constants";

test("offers the same UK hours across the spring clock change and excludes days outside the window", async () => {
  const service = new CalendarAvailabilityService(
    { getBusyPeriods: async () => [] },
    () => new Date("2026-03-27T12:00:00.000Z"),
  );

  const days = await service.getSlots(BOOKING_SCHEDULE);

  assert.equal(days.length, 7);
  assert.deepEqual(days[0].starts, [
    "2026-03-27T12:30:00.000Z",
    "2026-03-27T13:00:00.000Z",
    "2026-03-27T13:30:00.000Z",
  ]);
  assert.deepEqual(days[1].starts, []);
  assert.equal(days[3].date, "2026-03-30");
  assert.equal(days[3].starts[0], "2026-03-30T11:00:00.000Z");
  assert.equal(
    await service.getAvailableSlot(new Date("2026-04-03T11:00:00Z"), BOOKING_SCHEDULE),
    null,
  );
  assert.equal(
    await service.getAvailableSlot(new Date("2026-03-30T11:15:00Z"), BOOKING_SCHEDULE),
    null,
  );
});

test("treats a Calendar-level FreeBusy failure as unavailable", async () => {
  const client = new GoogleCalendarClient(
    () => ({
      clientId: "fixture",
      clientSecret: "fixture",
      refreshToken: "fixture",
      calendarId: "primary",
    }),
    async (input) => {
      const request = new URL(String(input));

      if (request.hostname === "oauth2.googleapis.com") {
        return Response.json({ access_token: "fixture", expires_in: 3600 });
      }

      return Response.json({
        calendars: { primary: { busy: [], errors: [{ reason: "notFound" }] } },
      });
    },
  );

  await assert.rejects(
    client.getBusyPeriods(new Date(0), new Date(1000)),
    /availability is unavailable/,
  );
});
