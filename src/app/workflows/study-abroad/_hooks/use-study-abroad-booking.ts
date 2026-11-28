import { useCallback } from "react";
import type { BookingAvailability, BookingResult } from "@/app/_components/booking/types";
import type { BookingRequest } from "@/contracts/booking.contract";
import { loadBookingSlots, submitBooking } from "../actions";

const INVITE_UNAVAILABLE = "This invitation is no longer available.";

export function useStudyAbroadBooking(uuid: string) {
  const loadSlots = useCallback(async (): Promise<BookingAvailability> => {
    const availability = await loadBookingSlots(uuid);

    if (availability.status === "invalid_invite") {
      return { status: "blocked", message: INVITE_UNAVAILABLE };
    }

    return availability;
  }, [uuid]);

  async function book(request: BookingRequest): Promise<BookingResult> {
    const result = await submitBooking({ ...request, uuid });

    switch (result.status) {
      case "invalid_invite":
        return { status: "blocked", message: INVITE_UNAVAILABLE };
      case "invalid_details":
        return { status: "failed", message: "Check your name, email and note and try again." };
      case "booking_failed":
        return { status: "failed", message: "We couldn’t save the booking. Please try again." };
      case "slot_taken":
      case "booking_pending":
        return { status: result.status };
      case "confirmed":
      case "invitation_pending":
        return result;
    }
  }

  return { loadSlots, submitBooking: book };
}
