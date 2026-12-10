"use client";

import { useEffect, useState, type ReactNode } from "react";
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
  media: WalkthroughMedia;
  transcript: ReactNode;
}) {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const probe = new AbortController();

    const timeout = window.setTimeout(() => probe.abort(), 4_000);

    // The MP4 is published last. No video bytes are needed to check whether the set is ready.
    void fetch(media.video, { method: "HEAD", credentials: "omit", signal: probe.signal })
      .then((response) => {
        if (
          !probe.signal.aborted &&
          response.ok &&
          response.headers.get("content-type")?.startsWith("video/")
        ) {
          setAvailable(true);
        }
      })
      .catch(() => {
        // The placeholder and transcript remain usable when the public host is unavailable.
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      window.clearTimeout(timeout);
      probe.abort();
    };
  }, [media.video]);

  return (
    <Walkthrough
      media={available ? media : null}
      label="Shopping assistant demo"
      transcript={transcript}
    >
      <BookingPanel
        title="Book a pilot walkthrough"
        meetingTitle="Shopping Assistant walkthrough"
        loadSlots={loadSlots}
        submitBooking={book}
      />
    </Walkthrough>
  );
}
