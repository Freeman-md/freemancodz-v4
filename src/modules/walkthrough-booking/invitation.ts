import "server-only";

import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import type { Logger } from "@/infrastructure/logging/logger";

type InvitationDependencies = {
  calendar: Pick<GoogleCalendarClient, "inviteGuest">;
  lookup: (eventId: string) => Promise<CalendarEvent | null>;
  logger: Pick<Logger, "info">;
  wait: (milliseconds: number) => Promise<void>;
};

const meetRecheckDelays = [0, 500, 1_500, 3_000] as const;

export type Reservation = {
  eventId: string;
  startsAt: string;
  proof?: string;
};

function guestInvited(event: CalendarEvent, email: string) {
  return (
    event.meetReady && event.guests.some((guest) => guest.toLowerCase() === email.toLowerCase())
  );
}

export function matchesReservation(event: CalendarEvent, reservation: Reservation) {
  return (
    event.id === reservation.eventId &&
    event.bookingKey === (reservation.proof ?? reservation.eventId) &&
    event.startsAt === reservation.startsAt
  );
}

export async function inviteToReservation(
  dependencies: InvitationDependencies,
  event: CalendarEvent,
  reservation: Reservation,
  email: string,
  canInvite = () => true,
  notifyGuest = true,
) {
  const { calendar, logger, wait } = dependencies;

  const pending = { status: "invitation_pending", startsAt: reservation.startsAt } as const;

  const confirmed = { status: "confirmed", startsAt: reservation.startsAt } as const;

  const unknown = { status: "booking_pending" } as const;

  let current = event;

  for (const waitMs of meetRecheckDelays) {
    if (current.meetReady) {
      break;
    }

    await wait(waitMs);
    const refreshed = await readForInvitation(dependencies, event.id);

    if (refreshed === undefined) {
      continue;
    }

    if (!refreshed || !matchesReservation(refreshed, reservation)) {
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
      logger.info("walkthrough.invitation_deferred", {
        reason: current.meetReady ? "guest_list_changed" : "meet_unavailable",
      });

      return pending;
    }

    const outcome = await calendar
      .inviteGuest(current, email, notifyGuest)
      .catch(() => ({ status: "update_unconfirmed" }) as const);

    if (outcome.status === "updated") {
      if (!matchesReservation(outcome.event, reservation)) {
        return unknown;
      }

      if (guestInvited(outcome.event, email)) {
        return confirmed;
      }
    } else {
      logger.info("walkthrough.invitation_update", {
        reason: outcome.status,
        ...("httpStatus" in outcome && { httpStatus: outcome.httpStatus }),
      });

      if (outcome.status === "rejected") {
        return outcome.httpStatus === 404 || outcome.httpStatus === 410 ? unknown : pending;
      }
    }

    // Reconcile before any second conditional write, including after a lost response.
    let refreshed = await readForInvitation(dependencies, event.id);

    if (refreshed === undefined) {
      await wait(500);
      refreshed = await readForInvitation(dependencies, event.id);
    }

    if (refreshed === undefined) {
      return pending;
    }

    if (!refreshed || !matchesReservation(refreshed, reservation)) {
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

async function readForInvitation({ lookup, logger }: InvitationDependencies, eventId: string) {
  try {
    return await lookup(eventId);
  } catch {
    logger.info("walkthrough.invitation_read", { reason: "read_unavailable" });

    return undefined;
  }
}
