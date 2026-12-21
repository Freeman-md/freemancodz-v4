import "server-only";

import { createHash, createHmac } from "node:crypto";
import {
  WORKFLOW_REVIEW_TITLE,
  type WorkflowReviewAvailability,
  type WorkflowReviewInput,
  type WorkflowReviewResult,
} from "@/contracts/workflow-review.contract";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type { RateLimitService } from "@/modules/rate-limit/public-types";
import type { WalkthroughBookingService } from "./service";

const minute = 60_000;

const notice = 45 * minute;

const scope = "free-workflow-review";

const meetingPreparation = [
  "A free 30-minute Workflow Review with Freeman on Google Meet.",
  "Bring one process you’d like to make easier. We’ll discuss how it runs today and the tools your team uses.",
  "You’ll get a short written assessment of what’s worth changing. If there’s a fit and you’d like help, Freeman will send a separate proposal for paid implementation.",
].join("\n\n");

export class WorkflowReviewService {
  constructor(
    private readonly booking: Pick<
      WalkthroughBookingService,
      "getSlots" | "reserve" | "matches" | "sendInvitation"
    >,
    private readonly calendar: Pick<GoogleCalendarClient, "inspectEvent">,
    private readonly limits: Pick<RateLimitService, "consumeTogether">,
    private readonly getSecret: () => string,
    private readonly now = () => Date.now(),
  ) {}

  async getSlots(ip: string): Promise<WorkflowReviewAvailability> {
    if (!(await this.allow(this.rule("availability", ip, 20, 10 * minute)))) {
      return { status: "denied" };
    }

    const availability = await this.booking.getSlots();

    const cutoff = this.now() + notice;

    return {
      ...availability,
      days: availability.days.map((day) => ({
        ...day,
        starts: day.starts.filter((start) => Date.parse(start) > cutoff),
      })),
    };
  }

  async book(input: WorkflowReviewInput, ip: string): Promise<WorkflowReviewResult> {
    if (!(await this.allow(this.rule("submission", ip, 5, 15 * minute)))) {
      return { status: "denied" };
    }

    const startsAt = new Date(input.startsAt).toISOString();

    const name = input.name.replace(/\s+/g, " ");

    const email = input.email.toLowerCase();

    const secret = this.getSecret();

    for (let sequence = 0; sequence < 5; sequence++) {
      const eventId = createHash("sha256")
        .update(JSON.stringify([scope, startsAt, sequence]))
        .digest("hex");

      const proof = createHmac("sha256", secret)
        .update(JSON.stringify([scope, eventId, input.attemptId, startsAt, email, name]))
        .digest("hex");

      const reservation = { eventId, startsAt, proof };

      const lookup = await this.calendar.inspectEvent(eventId);

      if (lookup.status === "found") {
        if (this.booking.matches(lookup.event, reservation)) {
          return this.booking.sendInvitation(
            lookup.event,
            reservation,
            email,
            () => Date.parse(startsAt) > this.now(),
          );
        }

        if (lookup.event.startsAt === startsAt) {
          return { status: "slot_taken" };
        }

        if (lookup.event.bookingKey === proof) {
          // An organiser moved this visitor’s event. Preserve it rather than sending another invite.
          const event = lookup.event;

          const invited =
            event.meetReady && event.guests.some((guest) => guest.toLowerCase() === email);

          return { status: invited ? "confirmed" : "invitation_pending", startsAt: event.startsAt };
        }
      }

      if (lookup.status !== "missing") {
        // A successor ID is possible only after Calendar proves a move or cancellation.
        continue;
      }

      if (Date.parse(startsAt) <= this.now() + notice) {
        return { status: "slot_taken" };
      }

      const result = await this.booking.reserve(
        reservation,
        { title: WORKFLOW_REVIEW_TITLE, privateDescription: meetingPreparation },
        () =>
          this.allow(
            this.rule("recipient", email, 2, 24 * 60 * minute),
            this.rule("global", "public", 4, 60 * minute),
          ),
      );

      if (result.status !== "reserved") {
        return { status: result.status };
      }

      if (!this.booking.matches(result.event, reservation)) {
        return { status: "slot_taken" };
      }

      return this.booking.sendInvitation(
        result.event,
        reservation,
        email,
        () => Date.parse(startsAt) > this.now(),
      );
    }

    return { status: "unavailable" };
  }

  private rule(id: string, identifier: string, limit: number, windowMs: number) {
    return { scope: `${scope}:${id}`, identifier, rules: [{ id, limit, windowMs }] };
  }

  private async allow(...checks: Parameters<RateLimitService["consumeTogether"]>[0]) {
    return (await this.limits.consumeTogether(checks)).allowed;
  }
}
