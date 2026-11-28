import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { logger } from "@/infrastructure/logging/logger";
import { studyAbroadService } from "@/modules/composition";
import { WalkthroughPlayer } from "./_components/WalkthroughPlayer";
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

  try {
    const prospectId = await studyAbroadService.validateInvite(uuid);

    video = prospectId ? await studyAbroadService.loadVideo() : null;
  } catch {
    logger.error("study_abroad.walkthrough_unavailable");

    return <WalkthroughUnavailable />;
  }

  if (!video) {
    notFound();
  }

  return <WalkthroughPlayer videoUrl={video.videoUrl} captionsUrl={video.captionsUrl} />;
}
