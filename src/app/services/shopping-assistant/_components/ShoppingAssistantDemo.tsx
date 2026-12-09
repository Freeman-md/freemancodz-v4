"use client";

import type { ReactNode } from "react";
import { BookingPanel } from "@/app/_components/booking/BookingPanel";
import type { BookingActions } from "@/app/_components/booking/types";
import { Walkthrough, type WalkthroughMedia } from "@/app/_components/service/Walkthrough";
import { loadBookingSlots, submitBooking } from "../actions";

const unavailable = "Booking is unavailable. Please try again later or email Freeman.";

const loadSlots: BookingActions["loadSlots"] = async () => {
  const slots = await loadBookingSlots();

  return slots.status === "available" ? slots : { status: "blocked", message: unavailable };
};

const book: BookingActions["submitBooking"] = async ({ startsAt, attemptId, name, email }) => {
  const result = await submitBooking({ startsAt, attemptId, name, email });

  switch (result.status) {
    case "denied":
    case "unavailable":
      return { status: "blocked", message: unavailable };
    case "invalid_details":
      return { status: "failed", message: "Check the booking details and try again." };
    case "slot_taken":
    case "booking_pending":
      return { status: result.status };
    case "confirmed":
    case "invitation_pending":
      return { status: result.status, startsAt: result.startsAt };
  }
};

export function ShoppingAssistantDemo({
  media,
  transcript,
}: {
  media: WalkthroughMedia | null;
  transcript: ReactNode;
}) {
  return (
    <Walkthrough media={media} label="Shopping assistant demo" transcript={transcript}>
      <BookingPanel
        title="Book a pilot walkthrough"
        meetingTitle="Shopping Assistant walkthrough"
        loadSlots={loadSlots}
        submitBooking={book}
      />
    </Walkthrough>
  );
}
