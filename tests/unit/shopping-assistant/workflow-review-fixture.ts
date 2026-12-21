import assert from "node:assert/strict";
import { parseEvent } from "@/infrastructure/google-calendar/schema";
import { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import { WalkthroughBookingService } from "@/modules/walkthrough-booking";
import { WorkflowReviewService } from "@/modules/walkthrough-booking/review-service";

export const input = {
  name: "Review Fixture",
  email: "review@example.test",
  attemptId: "00000000-0000-4000-8000-000000000035",
  startsAt: "2026-12-09T12:00:00Z",
};

export function makeFixture() {
  const time = { now: Date.parse("2026-12-09T09:00:00Z") };

  const events = new Map<string, CalendarEvent>();

  const counters = { creates: 0, invites: 0, newChecks: 0 };

  const flags = {
    busy: false,
    deny: false,
    loseInsert: false,
    loseInvite: false,
    unreadableEvent: false,
    meetReady: true,
  };

  const calendar = {
    async getEvent(id: string) {
      const event = events.get(id);

      if (event && flags.unreadableEvent) {
        flags.unreadableEvent = false;
        throw new Error("Fixture readback temporarily unavailable");
      }

      return event ? { ...event, meetReady: flags.meetReady } : null;
    },
    async inspectEvent(id: string) {
      const event = await this.getEvent(id);

      return event ? { status: "found" as const, event } : { status: "missing" as const };
    },
    async createEvent(request: {
      id: string;
      bookingKey?: string;
      title: string;
      start: Date;
      end: Date;
      privateDescription?: string;
    }) {
      if (events.has(request.id)) {
        throw new Error("Fixture event already exists");
      }

      assert.equal(request.title, "Workflow Review");
      assert.equal(request.end.getTime() - request.start.getTime(), 30 * 60_000);
      assert.match(request.privateDescription ?? "", /one process/);
      assert.doesNotMatch(request.privateDescription ?? "", /example\.test|Review Fixture/);

      const event = parseEvent({
        id: request.id,
        etag: "v1",
        start: { dateTime: request.start.toISOString() },
        end: { dateTime: request.end.toISOString() },
        extendedProperties: { private: { bookingKey: request.bookingKey } },
        ...(flags.meetReady && { hangoutLink: "https://meet.google.com/abc-defg-hij" }),
      });

      events.set(request.id, event);
      counters.creates++;
      if (flags.loseInsert) {
        throw new Error("Fixture insert response lost");
      }

      return event;
    },
    async inviteGuest(event: CalendarEvent, email: string, notifyGuest?: boolean) {
      assert.equal(notifyGuest, true);
      if (events.get(event.id)?.etag !== event.etag) {
        return { status: "version_conflict", httpStatus: 412 } as const;
      }

      const invited = { ...event, etag: "v2", guests: [email] };

      events.set(event.id, invited);
      counters.invites++;
      if (flags.loseInvite) {
        throw new Error("Fixture invitation response lost");
      }

      return { status: "updated", event: invited } as const;
    },
  };

  const availability = new CalendarAvailabilityService(
    {
      async getBusyPeriods() {
        return flags.busy
          ? [
              {
                start: new Date(input.startsAt),
                end: new Date("2026-12-09T13:00:00Z"),
              },
            ]
          : [];
      },
    },
    () => new Date(time.now),
  );

  const booking = new WalkthroughBookingService(
    availability,
    calendar,
    { info() {} },
    async () => {},
  );

  const review = new WorkflowReviewService(
    booking,
    calendar,
    {
      async consumeTogether(checks) {
        if (checks.length === 2) {
          counters.newChecks++;
          assert.deepEqual(
            checks.map(({ rules }) => rules[0].limit),
            [2, 4],
          );
        }

        return flags.deny
          ? { allowed: false, limit: 5, remaining: 0, resetAt: time.now + 60_000 }
          : { allowed: true, limit: 5, remaining: 4, resetAt: time.now + 60_000 };
      },
    },
    () => "review-unit-fixture-only",
    () => time.now,
  );

  return { review, events, counters, flags, time };
}
