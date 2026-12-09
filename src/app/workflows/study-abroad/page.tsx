import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { logger } from "@/infrastructure/logging/logger";
import { studyAbroadService } from "@/modules/composition";
import { ServiceIntro } from "@/app/_components/service/ServiceIntro";
import { WalkthroughBooking } from "./_components/WalkthroughBooking";
import { WalkthroughUnavailable } from "./_components/WalkthroughUnavailable";

export const metadata: Metadata = {
  title: "Study abroad workflow",
  robots: { index: false, follow: false },
};

export default async function StudyAbroadWorkflowPage({
  searchParams,
}: {
  searchParams: Promise<{ uuid?: string | string[] }>;
}) {
  const { uuid } = await searchParams;

  if (typeof uuid !== "string") {
    notFound();
  }

  let video;

  let stage = "invite";

  try {
    const prospectId = await studyAbroadService.validateInvite(uuid);

    if (prospectId) {
      stage = "playback";
      video = await studyAbroadService.loadVideo();
    }
  } catch (error) {
    const configurationMissing =
      error instanceof Error && error.message.startsWith("Missing required environment variable: ");

    logger.error("study_abroad.walkthrough_unavailable", { stage, configurationMissing });

    return <WalkthroughUnavailable />;
  }

  if (!video) {
    notFound();
  }

  return (
    <>
      <ServiceIntro
        id="walkthrough-heading"
        title="From student intake to a linked Google Drive folder"
      >
        <p>
          See how marking an intake ready in ClickUp creates a private Google Drive folder and links
          it back to the student’s case.
        </p>
      </ServiceIntro>
      <WalkthroughBooking videoUrl={video.videoUrl} captionsUrl={video.captionsUrl} />
    </>
  );
}
