import "server-only";

import { setTimeout as delay } from "node:timers/promises";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type {
  CalendarAvailabilityService,
  CalendarSchedule,
} from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import type { Logger } from "@/infrastructure/logging/logger";
import { inviteToReservation, matchesReservation, type Reservation } from "./invitation";

export const BOOKING_SCHEDULE = {
  timeZone: "Europe/London",
  days: 7,
  weekdays: [1, 2, 3, 4, 5],
  startHour: 12,
  endHour: 14,
  durationMinutes: 30,
} as const;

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
    return matchesReservation(event, reservation);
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
      // An unreadable event can still be a committed reservation.
      const event = await this.lookup(reservation.eventId).catch(() => null);

      return event
        ? ({ status: "reserved", event } as const)
        : ({ status: "booking_pending" } as const);
    }
  }

  sendInvitation(
    event: CalendarEvent,
    reservation: Reservation,
    email: string,
    canInvite = () => true,
    notifyGuest = true,
  ) {
    return inviteToReservation(
      {
        calendar: this.calendar,
        lookup: (eventId) => this.lookup(eventId),
        logger: this.logger,
        wait: (milliseconds) => this.wait(milliseconds),
      },
      event,
      reservation,
      email,
      canInvite,
      notifyGuest,
    );
  }
}
