"use client";

import { BookingPanel } from "@/app/_components/booking/BookingPanel";
import { Walkthrough } from "@/app/_components/service/Walkthrough";
import { useStudyAbroadBooking } from "../_hooks/use-study-abroad-booking";

function StudyAbroadBooking() {
  const uuid = new URLSearchParams(window.location.search).get("uuid") ?? "";

  const actions = useStudyAbroadBooking(uuid);

  return (
    <BookingPanel
      title="Book a call about your admissions workflow"
      meetingTitle="Study abroad workflow discussion"
      includeNote
      {...actions}
    />
  );
}

export function WalkthroughBooking({
  videoUrl,
  captionsUrl,
}: {
  videoUrl: string;
  captionsUrl: string;
}) {
  return (
    <Walkthrough
      label="Study abroad workflow walkthrough"
      media={{ video: videoUrl, captions: captionsUrl }}
      defaultCaptions
    >
      <StudyAbroadBooking />
    </Walkthrough>
  );
}
