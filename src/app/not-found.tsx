import Link from "next/link";
import { SiteLayout } from "./_components/layout/SiteLayout";
import { ServiceIntro } from "./_components/service/ServiceIntro";

export default function NotFound() {
  return (
    <SiteLayout variant="service">
      <ServiceIntro title="Page not found">
        <p>You can find the published case studies in Work.</p>
        <Link className="home-action" href="/work">
          Back to Work
        </Link>
      </ServiceIntro>
    </SiteLayout>
  );
}
