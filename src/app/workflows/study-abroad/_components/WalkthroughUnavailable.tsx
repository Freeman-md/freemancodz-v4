import { Container } from "../../../_components/layout/Container";
import { SiteLayout } from "../../../_components/layout/SiteLayout";

export function WalkthroughUnavailable() {
  return (
    <SiteLayout>
      <Container className="py-24 md:py-32">
        <h1 className="text-3xl font-semibold">The walkthrough is temporarily unavailable</h1>
        <p className="mt-4 text-muted">Please reopen this link in a moment.</p>
      </Container>
    </SiteLayout>
  );
}
