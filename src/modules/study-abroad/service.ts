import "server-only";

import { createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import {
  inviteSchema,
  type BookCallInput,
  type BookCallResult,
  type BookingAvailability,
} from "@/contracts/study-abroad-booking.contract";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type { CalendarAvailabilityService } from "@/infrastructure/google-calendar/service";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import type { VercelBlobClient } from "@/infrastructure/vercel/blob-client";
import {
  BOOKING_EVENT_TITLE,
  BOOKING_SCHEDULE,
  MEET_RECHECK_DELAYS_MS,
  WALKTHROUGH_PREFIX,
} from "./constants";
import type { ProspectCall, StudyAbroadRepository } from "./repository";

function matchesEvent(event: CalendarEvent, call: ProspectCall) {
  return (
    event.id === call.eventId &&
    event.bookingKey === call.eventId &&
    event.startsAt === call.startsAt
  );
}

function guestInvited(event: CalendarEvent, email: string) {
  return (
    event.meetReady && event.guests.some((guest) => guest.toLowerCase() === email.toLowerCase())
  );
}

export class StudyAbroadService {
  constructor(
    private readonly repository: Pick<
      StudyAbroadRepository,
      "findProspectByUuid" | "findCall" | "saveCall"
    >,
    private readonly blob: Pick<VercelBlobClient, "readUrl">,
    private readonly availability: Pick<
      CalendarAvailabilityService,
      "getSlots" | "getAvailableSlot"
    >,
    private readonly calendar: Pick<
      GoogleCalendarClient,
      "getEvent" | "createEvent" | "inviteGuest" | "deleteEvent"
    >,
    private readonly wait: (milliseconds: number) => Promise<void> = delay,
  ) {}

  async validateInvite(uuid: string): Promise<string | null> {
    const parsed = inviteSchema.safeParse(uuid);

    return parsed.success ? this.repository.findProspectByUuid(parsed.data) : null;
  }

  async loadVideo() {
    const [videoUrl, captionsUrl] = await Promise.all([
      this.blob.readUrl(`${WALKTHROUGH_PREFIX}/walkthrough.mp4`),
      this.blob.readUrl(`${WALKTHROUGH_PREFIX}/captions.vtt`),
    ]);

    return { videoUrl, captionsUrl };
  }

  async getSlots(uuid: string): Promise<BookingAvailability> {
    if (!(await this.validateInvite(uuid))) {
      return { status: "invalid_invite" };
    }

    return {
      status: "available",
      days: await this.availability.getSlots(BOOKING_SCHEDULE),
      timeZone: BOOKING_SCHEDULE.timeZone,
      durationMinutes: BOOKING_SCHEDULE.durationMinutes,
    };
  }

  async bookCall(input: BookCallInput): Promise<BookCallResult> {
    const prospectId = await this.validateInvite(input.uuid);

    if (!prospectId) {
      return { status: "invalid_invite" };
    }

    const start = new Date(input.startsAt);

    const call = {
      eventId: createHash("sha256").update(`${prospectId}:${input.attemptId}`).digest("hex"),
      prospectId,
      startsAt: start.toISOString(),
      name: input.name,
      email: input.email,
      note: input.note ?? "",
    };

    let [event, saved] = await Promise.all([
      this.calendar.getEvent(call.eventId),
      this.repository.findCall(call.eventId),
    ]);

    if (!event) {
      if (saved) {
        return { status: "booking_pending" };
      }

      const slot = await this.availability.getAvailableSlot(start, BOOKING_SCHEDULE);

      if (!slot) {
        return { status: "slot_taken" };
      }

      event = await this.createEvent(call.eventId, slot);
    }

    if (!event || !matchesEvent(event, call)) {
      return { status: "booking_pending" };
    }

    if (!saved) {
      if (event.guests.length) {
        return { status: "booking_pending" };
      }

      const result = await this.saveCall(call, event);

      if (result.status !== "saved") {
        return result;
      }

      saved = result.call;
    }

    if (saved.prospectId !== prospectId || !matchesEvent(event, saved)) {
      return { status: "booking_pending" };
    }

    return this.sendInvitation(event, saved);
  }

  private async createEvent(id: string, slot: { start: Date; end: Date }) {
    try {
      return await this.calendar.createEvent({
        id,
        title: BOOKING_EVENT_TITLE,
        ...slot,
        timeZone: BOOKING_SCHEDULE.timeZone,
      });
    } catch {
      // The create may have succeeded before its response was lost.
      return this.calendar.getEvent(id);
    }
  }

  private async saveCall(call: ProspectCall, event: CalendarEvent) {
    let rejected = false;

    try {
      if (await this.repository.saveCall(call)) {
        return { status: "saved", call } as const;
      }

      rejected = true;
    } catch {
      // Confirm the Airtable outcome before considering any Calendar cleanup.
    }

    const saved = await this.repository.findCall(call.eventId);

    if (saved) {
      return { status: "saved", call: saved } as const;
    }

    if (rejected && (await this.removeUninvitedEvent(event))) {
      return { status: "booking_failed" } as const;
    }

    return { status: "booking_pending" } as const;
  }

  private async removeUninvitedEvent(event: CalendarEvent) {
    try {
      await this.calendar.deleteEvent(event);
    } catch {
      // A conditional deletion can fail or succeed without an acknowledgement.
    }

    return (await this.calendar.getEvent(event.id)) === null;
  }

  private async sendInvitation(event: CalendarEvent, call: ProspectCall): Promise<BookCallResult> {
    const pending = { status: "invitation_pending", startsAt: call.startsAt } as const;

    const confirmed = { status: "confirmed", startsAt: call.startsAt } as const;

    try {
      let current = event;

      // Calendar generates the Meet link asynchronously.
      for (const waitMs of MEET_RECHECK_DELAYS_MS) {
        if (current.meetReady) {
          break;
        }

        await this.wait(waitMs);
        const refreshed = await this.calendar.getEvent(event.id);

        if (!refreshed || !matchesEvent(refreshed, call)) {
          return { status: "booking_pending" };
        }

        current = refreshed;
      }

      if (guestInvited(current, call.email)) {
        return confirmed;
      }

      if (!current.meetReady || current.guests.length) {
        return pending;
      }

      const invited = await this.calendar.inviteGuest(current, call.email);

      return matchesEvent(invited, call) && guestInvited(invited, call.email) ? confirmed : pending;
    } catch {
      const current = await this.calendar.getEvent(event.id).catch(() => undefined);

      if (current === null || (current && !matchesEvent(current, call))) {
        return { status: "booking_pending" };
      }

      return current && guestInvited(current, call.email) ? confirmed : pending;
    }
  }
}
