import "server-only";

import { setTimeout as delay } from "node:timers/promises";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type {
  CalendarAvailabilityService,
  CalendarSchedule,
} from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import type { Logger } from "@/infrastructure/logging/logger";

export const BOOKING_SCHEDULE = {
  timeZone: "Europe/London",
  days: 7,
  weekdays: [1, 2, 3, 4, 5],
  startHour: 12,
  endHour: 14,
  durationMinutes: 30,
} as const;

const meetRecheckDelays = [0, 500, 1_500, 3_000] as const;

type Reservation = {
  eventId: string;
  startsAt: string;
  proof?: string;
};

function guestInvited(event: CalendarEvent, email: string) {
  return (
    event.meetReady && event.guests.some((guest) => guest.toLowerCase() === email.toLowerCase())
  );
}

export class WalkthroughBookingService {
  constructor(
    private readonly availability: Pick<
      CalendarAvailabilityService,
      "getSlots" | "getAvailableSlot"
    >,
    private readonly calendar: Pick<
      GoogleCalendarClient,
      "getEvent" | "createEvent" | "inviteGuest"
    >,
    private readonly logger: Pick<Logger, "info">,
    private readonly wait: (milliseconds: number) => Promise<void> = delay,
    private readonly schedule: CalendarSchedule = BOOKING_SCHEDULE,
  ) {}

  async getSlots() {
    return {
      status: "available",
      days: await this.availability.getSlots(this.schedule),
      timeZone: this.schedule.timeZone,
      durationMinutes: this.schedule.durationMinutes,
    } as const;
  }

  checkSlot(startsAt: string) {
    return this.availability.getAvailableSlot(new Date(startsAt), this.schedule);
  }

  lookup(eventId: string) {
    return this.calendar.getEvent(eventId);
  }

  matches(event: CalendarEvent, reservation: Reservation) {
    return (
      event.id === reservation.eventId &&
      event.bookingKey === (reservation.proof ?? reservation.eventId) &&
      event.startsAt === reservation.startsAt
    );
  }

  async reserve(
    reservation: Reservation,
    details: { title: string; privateDescription?: string },
    beforeInsert?: () => Promise<boolean>,
  ) {
    const slot = await this.checkSlot(reservation.startsAt);

    if (!slot) {
      // A duplicate request may have just acquired this slot.
      const existing = await this.lookup(reservation.eventId);

      return existing
        ? ({ status: "reserved", event: existing } as const)
        : ({ status: "slot_taken" } as const);
    }

    if (beforeInsert && !(await beforeInsert())) {
      const existing = await this.lookup(reservation.eventId);

      return existing
        ? ({ status: "reserved", event: existing } as const)
        : ({ status: "denied" } as const);
    }

    try {
      const event = await this.calendar.createEvent({
        id: reservation.eventId,
        bookingKey: reservation.proof,
        ...details,
        ...slot,
        timeZone: this.schedule.timeZone,
      });

      return { status: "reserved", event } as const;
    } catch {
      // Calendar may have saved the event before its response was lost.
      const event = await this.lookup(reservation.eventId);

      return event
        ? ({ status: "reserved", event } as const)
        : ({ status: "booking_pending" } as const);
    }
  }

  async sendInvitation(
    event: CalendarEvent,
    reservation: Reservation,
    email: string,
    canInvite = () => true,
    notifyGuest = true,
  ) {
    const pending = { status: "invitation_pending", startsAt: reservation.startsAt } as const;

    const confirmed = { status: "confirmed", startsAt: reservation.startsAt } as const;

    const unknown = { status: "booking_pending" } as const;

    let current = event;

    for (const waitMs of meetRecheckDelays) {
      if (current.meetReady) {
        break;
      }

      await this.wait(waitMs);
      const refreshed = await this.readForInvitation(event.id);

      if (refreshed === undefined) {
        continue;
      }

      if (!refreshed || !this.matches(refreshed, reservation)) {
        return unknown;
      }

      current = refreshed;
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      if (guestInvited(current, email)) {
        return confirmed;
      }

      if (!canInvite()) {
        return pending;
      }

      if (!current.meetReady || current.guests.length) {
        this.logger.info("walkthrough.invitation_deferred", {
          reason: current.meetReady ? "guest_list_changed" : "meet_unavailable",
        });

        return pending;
      }

      const outcome = await this.calendar
        .inviteGuest(current, email, notifyGuest)
        .catch(() => ({ status: "update_unconfirmed" }) as const);

      if (outcome.status === "updated") {
        if (!this.matches(outcome.event, reservation)) {
          return unknown;
        }

        if (guestInvited(outcome.event, email)) {
          return confirmed;
        }
      } else {
        this.logger.info("walkthrough.invitation_update", {
          reason: outcome.status,
          ...("httpStatus" in outcome && { httpStatus: outcome.httpStatus }),
        });

        if (outcome.status === "rejected") {
          return outcome.httpStatus === 404 || outcome.httpStatus === 410 ? unknown : pending;
        }
      }

      // Reconcile before any second conditional write, including after a lost response.
      let refreshed = await this.readForInvitation(event.id);

      if (refreshed === undefined) {
        await this.wait(500);
        refreshed = await this.readForInvitation(event.id);
      }

      if (refreshed === undefined) {
        return pending;
      }

      if (!refreshed || !this.matches(refreshed, reservation)) {
        return unknown;
      }

      if (guestInvited(refreshed, email)) {
        return confirmed;
      }

      if (outcome.status === "updated") {
        return pending;
      }

      // A 412 proves this write had no effect. An ambiguous result may have sent an
      // invitation that the organiser removed, so retry it only on the original version.
      const versionChanged = refreshed.etag !== current.etag;

      const canRetry = outcome.status === "version_conflict" ? versionChanged : !versionChanged;

      if (!canRetry) {
        return pending;
      }

      current = refreshed;
    }

    return pending;
  }

  private async readForInvitation(eventId: string) {
    try {
      return await this.lookup(eventId);
    } catch {
      this.logger.info("walkthrough.invitation_read", { reason: "read_unavailable" });

      return undefined;
    }
  }
}
