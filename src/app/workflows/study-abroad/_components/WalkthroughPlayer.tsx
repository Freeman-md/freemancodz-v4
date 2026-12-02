import { WalkthroughBooking } from "./WalkthroughBooking";

export function WalkthroughPlayer({
  videoUrl,
  captionsUrl,
}: {
  videoUrl: string;
  captionsUrl: string;
}) {
  return (
    <section className="home-section site-page-section" aria-labelledby="walkthrough-heading">
      <h1
        id="walkthrough-heading"
        className="max-w-[680px] text-4xl font-semibold tracking-tight md:text-6xl"
      >
        From student intake to a linked Google Drive folder
      </h1>
      <p className="mt-4 max-w-[570px] text-[var(--page-muted)] md:text-lg">
        See how marking an intake ready in ClickUp creates a private Google Drive folder and links
        it back to the student’s case.
      </p>
      <WalkthroughBooking videoUrl={videoUrl} captionsUrl={captionsUrl} />
    </section>
  );
}
