import assert from "node:assert/strict";
import { WORKFLOW_ASSESSMENT_TITLE } from "@/contracts/workflow-assessment.contract";
import { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import { BOOKING_SCHEDULE, WalkthroughBookingService } from "@/modules/walkthrough-booking";
import { input, type BookingFaults } from "./booking-fixture-data";

export function createBookingCalendar({
  events,
  faults,
  writes,
  attempts,
  diagnostics,
  purpose,
}: {
  events: Map<string, CalendarEvent>;
  faults: BookingFaults;
  writes: string[];
  attempts: string[];
  diagnostics: unknown[];
  purpose: "shopping_walkthrough" | "workflow_assessment";
}) {
  return new WalkthroughBookingService(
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
}
