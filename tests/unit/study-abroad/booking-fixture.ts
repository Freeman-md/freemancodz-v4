import assert from "node:assert/strict";
import { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import type { ProspectCall } from "@/modules/study-abroad/repository";
import { WalkthroughBookingService } from "@/modules/walkthrough-booking";
import { StudyAbroadService } from "@/modules/study-abroad/service";

export const BOOKING_INPUT = {
  uuid: "00000000-0000-4000-8000-000000000001",
  attemptId: "00000000-0000-4000-8000-000000000002",
  startsAt: "2026-11-30T12:00:00.000Z",
  name: "Test Visitor",
  email: "visitor@example.test",
  note: "Transcript workflow",
};

export function bookingFixture() {
  const writes: string[] = [];

  const waits: number[] = [];

  const faults = {
    inviteInvalid: false,
    lostCalendarCreate: false,
    lostAirtableSave: false,
    airtableUnavailable: false,
    airtableRejectsSave: false,
    meetPending: false,
    lostInvitation: false,
    slotTaken: false,
  };

  let event: CalendarEvent | null = null;

  let saved: ProspectCall | null = null;

  function getEvent() {
    return event ? { ...event, meetReady: !faults.meetPending } : null;
  }

  const service = new StudyAbroadService(
    {
      async findProspectByUuid() {
        return faults.inviteInvalid ? null : "recFixture";
      },
      async findCall() {
        return saved;
      },
      async saveCall(call) {
        writes.push("save call");

        if (faults.airtableRejectsSave) {
          return false;
        }

        if (faults.airtableUnavailable) {
          throw new Error("Airtable is unavailable");
        }

        saved = call;

        if (faults.lostAirtableSave) {
          throw new Error("Lost Airtable acknowledgement");
        }

        return true;
      },
    },
    { readUrl: async () => assert.fail("Booking must not load video") },
    new WalkthroughBookingService(
      new CalendarAvailabilityService(
        {
          async getBusyPeriods() {
            return faults.slotTaken || event
              ? [
                  {
                    start: new Date(BOOKING_INPUT.startsAt),
                    end: new Date("2026-11-30T12:30:00.000Z"),
                  },
                ]
              : [];
          },
        },
        () => new Date("2026-11-30T09:00:00.000Z"),
      ),
      {
        async getEvent(id) {
          return event?.id === id ? getEvent() : null;
        },
        async createEvent(input) {
          assert.notEqual(faults.slotTaken, true);
          writes.push("create event");
          event = {
            id: input.id,
            etag: "fixture-event-version",
            bookingKey: input.id,
            startsAt: input.start.toISOString(),
            guests: [],
            meetReady: !faults.meetPending,
          };

          if (faults.lostCalendarCreate) {
            throw new Error("Lost Calendar acknowledgement");
          }

          return event;
        },
        async inviteGuest(current, email) {
          assert.equal(saved?.eventId, current.id);
          assert.equal(saved?.email, email);
          writes.push("invite guest");
          event = { ...current, guests: [email] };

          if (faults.lostInvitation) {
            throw new Error("Lost Calendar invitation acknowledgement");
          }

          return { status: "updated", event };
        },
      },
      { info: () => {} },
      async (milliseconds) => {
        waits.push(milliseconds);
      },
    ),
    {
      async deleteEvent() {
        writes.push("delete event");
        event = null;
      },
    },
  );

  return { service, faults, writes, waits, getEvent, getCall: () => saved };
}
