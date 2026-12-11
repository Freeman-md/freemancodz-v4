"use client";

import { BookingPanel } from "@/app/_components/booking/BookingPanel";
import type { BookingActions } from "@/app/_components/booking/types";
import { loadBookingSlots, submitBooking } from "../actions";

const unavailable = "Booking is unavailable. Please try again later or email Freeman.";

const loadSlots: BookingActions["loadSlots"] = async () => {
  const slots = await loadBookingSlots();

  return slots.status === "available" ? slots : { status: "blocked", message: unavailable };
};

const book: BookingActions["submitBooking"] = async (
  { startsAt, attemptId, name, email },
  attemptStartedAt,
) => {
  const result = await submitBooking({ startsAt, attemptId, name, email }, attemptStartedAt);

  switch (result.status) {
    case "denied":
    case "unavailable":
      return { status: "blocked", message: unavailable };
    case "invalid_details":
      return { status: "failed", message: "Check the booking details and try again." };
    case "checkout":
      return result;
    case "slot_taken":
    case "booking_pending":
      return { status: result.status };
    case "confirmed":
    case "invitation_pending":
      return { status: result.status, startsAt: result.startsAt };
  }
};

export function ShoppingBooking({ price }: { price: string | null }) {
  return (
    <BookingPanel
      title="Choose a time"
      meetingTitle="Shopping Assistant walkthrough"
      loadSlots={loadSlots}
      submitBooking={book}
      submitLabel={price ? `Pay ${price} via Stripe` : undefined}
    />
  );
}
