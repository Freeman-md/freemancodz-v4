"use server";

import {
  bookCallSchema,
  inviteSchema,
  type BookCallResult,
  type BookingAvailability,
} from "@/contracts/study-abroad-booking.contract";
import { logger } from "@/infrastructure/logging/logger";
import { studyAbroadService } from "@/modules/composition";

export async function loadBookingSlots(uuid: unknown): Promise<BookingAvailability> {
  const invite = inviteSchema.safeParse(uuid);

  if (!invite.success) {
    return { status: "invalid_invite" };
  }

  try {
    return await studyAbroadService.getSlots(invite.data);
  } catch {
    logger.error("study_abroad.slots_unavailable");

    return { status: "unavailable" };
  }
}

export async function submitBooking(input: unknown): Promise<BookCallResult> {
  const booking = bookCallSchema.safeParse(input);

  if (!booking.success) {
    return { status: "invalid_details" };
  }

  try {
    return await studyAbroadService.bookCall(booking.data);
  } catch {
    logger.error("study_abroad.booking_outcome_unavailable");

    return { status: "booking_pending" };
  }
}
