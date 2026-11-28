import { Container } from "../../../_components/layout/Container";
import { SiteLayout } from "../../../_components/layout/SiteLayout";

export function WalkthroughPlayer({
  videoUrl,
  captionsUrl,
}: {
  videoUrl: string;
  captionsUrl: string;
}) {
  return (
    <SiteLayout>
      <Container className="py-12 md:py-20">
        <section className="mx-auto max-w-[920px]">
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
            src={videoUrl}
          >
            <track kind="captions" src={captionsUrl} srcLang="en" label="English" default />
          </video>
        </section>
      </Container>
    </SiteLayout>
  );
}
