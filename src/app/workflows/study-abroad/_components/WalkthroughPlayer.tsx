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
        From WhatsApp to the right student case
      </h1>
      <p className="mt-4 max-w-[570px] text-[var(--page-muted)] md:text-lg">
        See how a student uploads a transcript and how their adviser opens it from the matching
        case.
      </p>
      <WalkthroughBooking videoUrl={videoUrl} captionsUrl={captionsUrl} />
    </section>
  );
}
