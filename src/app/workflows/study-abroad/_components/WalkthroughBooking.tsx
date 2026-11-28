"use client";

import { useState } from "react";
import { BookingPanel } from "@/app/_components/booking/BookingPanel";
import { useStudyAbroadBooking } from "../_hooks/use-study-abroad-booking";

function StudyAbroadBooking({ uuid }: { uuid: string }) {
  const { loadSlots, submitBooking } = useStudyAbroadBooking(uuid);

  return (
    <div className="mt-8">
      <BookingPanel
        title="Book a call about your admissions workflow"
        meetingTitle="Study abroad workflow discussion"
        loadSlots={loadSlots}
        submitBooking={submitBooking}
      />
    </div>
  );
}

export function WalkthroughBooking({
  videoUrl,
  captionsUrl,
}: {
  videoUrl: string;
  captionsUrl: string;
}) {
  const [invite, setInvite] = useState<string | null>(null);

  return (
    <>
      <video
        aria-label="Study abroad workflow walkthrough"
        className="mt-8 aspect-video w-full rounded-2xl bg-black"
        controls
        crossOrigin="anonymous"
        playsInline
        preload="metadata"
        src={videoUrl}
        onEnded={() => setInvite(new URLSearchParams(window.location.search).get("uuid"))}
      >
        <track kind="captions" src={captionsUrl} srcLang="en" label="English" default />
      </video>
      {invite && <StudyAbroadBooking key={invite} uuid={invite} />}
    </>
  );
}
