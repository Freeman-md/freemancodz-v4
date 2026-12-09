import "server-only";

import { setTimeout as delay } from "node:timers/promises";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";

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
    private readonly wait: (milliseconds: number) => Promise<void> = delay,
  ) {}

  async getSlots() {
    return {
      status: "available",
      days: await this.availability.getSlots(BOOKING_SCHEDULE),
      timeZone: BOOKING_SCHEDULE.timeZone,
      durationMinutes: BOOKING_SCHEDULE.durationMinutes,
    } as const;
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
    const slot = await this.availability.getAvailableSlot(
      new Date(reservation.startsAt),
      BOOKING_SCHEDULE,
    );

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
        timeZone: BOOKING_SCHEDULE.timeZone,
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

  async sendInvitation(event: CalendarEvent, reservation: Reservation, email: string) {
    const pending = { status: "invitation_pending", startsAt: reservation.startsAt } as const;

    const confirmed = { status: "confirmed", startsAt: reservation.startsAt } as const;

    try {
      let current = event;

      for (const waitMs of meetRecheckDelays) {
        if (current.meetReady) {
          break;
        }

        await this.wait(waitMs);
        const refreshed = await this.lookup(event.id);

        if (!refreshed || !this.matches(refreshed, reservation)) {
          return { status: "booking_pending" } as const;
        }

        current = refreshed;
      }

      if (guestInvited(current, email)) {
        return confirmed;
      }

      if (!current.meetReady || current.guests.length) {
        return pending;
      }

      const invited = await this.calendar.inviteGuest(current, email);

      if (!this.matches(invited, reservation)) {
        return { status: "booking_pending" } as const;
      }

      return guestInvited(invited, email) ? confirmed : pending;
    } catch {
      const current = await this.lookup(event.id).catch(() => undefined);

      if (current === null || (current && !this.matches(current, reservation))) {
        return { status: "booking_pending" } as const;
      }

      return current && guestInvited(current, email) ? confirmed : pending;
    }
  }
}
