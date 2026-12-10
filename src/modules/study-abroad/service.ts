import "server-only";

import { createHash } from "node:crypto";
import {
  inviteSchema,
  type BookCallInput,
  type BookCallResult,
  type BookingAvailability,
} from "@/contracts/study-abroad-booking.contract";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import type { VercelBlobClient } from "@/infrastructure/vercel/blob-client";
import type { WalkthroughBookingService } from "@/modules/walkthrough-booking";
import { BOOKING_EVENT_TITLE, WALKTHROUGH_PREFIX } from "./constants";
import type { ProspectCall, StudyAbroadRepository } from "./repository";

export class StudyAbroadService {
  constructor(
    private readonly repository: Pick<
      StudyAbroadRepository,
      "findProspectByUuid" | "findCall" | "saveCall"
    >,
    private readonly blob: Pick<VercelBlobClient, "readUrl">,
    private readonly booking: Pick<
      WalkthroughBookingService,
      "getSlots" | "lookup" | "reserve" | "matches" | "sendInvitation"
    >,
    private readonly calendar: Pick<GoogleCalendarClient, "deleteEvent">,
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

    return this.booking.getSlots();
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
      this.booking.lookup(call.eventId),
      this.repository.findCall(call.eventId),
    ]);

    if (!event) {
      if (saved) {
        return { status: "booking_pending" };
      }

      const result = await this.booking.reserve(call, { title: BOOKING_EVENT_TITLE });

      if (result.status !== "reserved") {
        return { status: result.status === "slot_taken" ? "slot_taken" : "booking_pending" };
      }

      event = result.event;
    }

    if (!event || !this.booking.matches(event, call)) {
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

    if (saved.prospectId !== prospectId || !this.booking.matches(event, saved)) {
      return { status: "booking_pending" };
    }

    return this.booking.sendInvitation(event, saved, saved.email);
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

    return (await this.booking.lookup(event.id)) === null;
  }
}
