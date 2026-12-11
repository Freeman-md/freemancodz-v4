"use client";

import { SiteLayout } from "./_components/layout/SiteLayout";
import { ServiceIntro } from "./_components/service/ServiceIntro";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <SiteLayout variant="service">
      <div role="alert">
        <ServiceIntro title="Something went wrong.">
          <p>The portfolio content could not be displayed.</p>
          <button type="button" className="home-action" onClick={reset}>
            Try again
          </button>
        </ServiceIntro>
      </div>
    </SiteLayout>
  );
}
