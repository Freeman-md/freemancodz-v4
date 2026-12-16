import "server-only";

import { createHash } from "node:crypto";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import {
  offers,
  reservationProof,
  type BookingPurpose,
  type CheckoutBookingInput,
} from "./checkout-details";
import type { WalkthroughBookingService } from "./service";

export type CheckoutReservationDependencies = {
  booking: Pick<WalkthroughBookingService, "reserve" | "matches" | "sendInvitation">;
  calendar: Pick<GoogleCalendarClient, "inspectEvent">;
  getSecret: () => string;
  now: () => number;
  purpose: BookingPurpose;
};

const assessmentPrep = [
  "Up to 60 minutes with Freeman to talk through how your business works and where things get held up.",
  "If you’d like to prepare, bring one example of something you do repeatedly. I’ll guide the session either way.",
  "Your three prioritised opportunities and tailored implementation toolkits follow within 24–48 hours after the session.",
].join("\n\n");

export async function reserveAndInvite(
  { booking, calendar, getSecret, now, purpose }: CheckoutReservationDependencies,
  { attemptId, name, email, startsAt }: CheckoutBookingInput,
  checkout: { sessionId: string; eventId: string; branded: boolean } | null,
  beforeInsert?: () => Promise<boolean>,
) {
  const details = { attemptId, name, email, startsAt };

  const eventId =
    checkout?.eventId ??
    createHash("sha256").update(`${offers[purpose].scope}:${attemptId}`).digest("hex");

  const proof = reservationProof(purpose, getSecret, eventId, details, checkout?.sessionId ?? null);

  const reservation = { eventId, startsAt, proof };

  const lookup = await calendar.inspectEvent(eventId);

  if (checkout && lookup.status === "cancelled") {
    // A replay may resolve the original charge, but only a new checkout may claim a successor ID.
    return { status: "slot_taken" } as const;
  }

  let event = lookup.status === "found" ? lookup.event : null;

  if (checkout && event?.bookingKey === proof && event.startsAt !== startsAt) {
    const invited = event.meetReady && event.guests.some((guest) => guest.toLowerCase() === email);

    return {
      status: invited ? "confirmed" : "invitation_pending",
      startsAt: event.startsAt,
    } as const;
  }

  if (!event) {
    const result = await booking.reserve(
      reservation,
      {
        title: offers[purpose].title,
        privateDescription:
          purpose === "workflow_assessment" ? assessmentPrep : `Name: ${name}\nEmail: ${email}`,
      },
      beforeInsert,
    );

    if (result.status !== "reserved") {
      return { status: result.status };
    }

    event = result.event;
  }

  if (!booking.matches(event, reservation)) {
    return { status: checkout ? "slot_taken" : "invalid_details" } as const;
  }

  return booking.sendInvitation(
    event,
    reservation,
    email,
    () => !checkout || Date.parse(startsAt) > now(),
    !checkout?.branded,
  );
}

export async function findPaidSlot(
  calendar: Pick<GoogleCalendarClient, "inspectEvent">,
  purpose: BookingPurpose,
  startsAt: string,
) {
  // Use the next identity only after Calendar proves the previous event was cancelled or moved.
  for (let sequence = 0; sequence < 5; sequence++) {
    const id = createHash("sha256")
      .update(`${offers[purpose].scope}:paid:${startsAt}` + (sequence ? `:${sequence}` : ""))
      .digest("hex");

    const lookup = await calendar.inspectEvent(id);

    if (lookup.status === "missing") {
      return { id, event: null } as const;
    }

    if (lookup.status === "found" && lookup.event.startsAt === startsAt) {
      return { id, event: lookup.event } as const;
    }
  }

  return null;
}
