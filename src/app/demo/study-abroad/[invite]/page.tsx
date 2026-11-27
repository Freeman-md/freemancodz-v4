import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { studyAbroadDemoService } from "@/modules/composition";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Study abroad workflow demo",
  robots: { index: false, follow: false },
};

export default async function StudyAbroadDemoPage({
  params,
}: {
  params: Promise<{ invite: string }>;
}) {
  const { invite } = await params;

  const demo = await studyAbroadDemoService.open(invite);

  if (demo.status === "invalid") {
    notFound();
  }

  if (demo.status === "unavailable") {
    return (
      <main className="mx-auto w-full max-w-[920px] px-5 py-16 md:py-24">
        <h1 className="text-3xl font-semibold">The walkthrough is temporarily unavailable</h1>
        <p className="mt-4 text-muted">Please reopen this link in a moment.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[920px] px-5 py-12 md:px-6 md:py-20">
      <h1 className="max-w-[680px] text-4xl font-semibold tracking-tight md:text-6xl">
        From WhatsApp to the right student case
      </h1>
      <p className="mt-4 max-w-[570px] text-muted md:text-lg">
        See how a student uploads a transcript and how their adviser opens it from the matching
        case.
      </p>
      <video
        aria-label="Study abroad workflow walkthrough"
        className="mt-8 aspect-video w-full rounded-2xl bg-black"
        controls
        crossOrigin="anonymous"
        playsInline
        preload="metadata"
        src={demo.videoUrl}
      >
        <track kind="captions" src={demo.captionsUrl} srcLang="en" label="English" default />
      </video>
    </main>
  );
}
