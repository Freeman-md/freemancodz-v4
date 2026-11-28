import { Container } from "../../_components/layout/Container";
import { SiteLayout } from "../../_components/layout/SiteLayout";

export default function StudyAbroadWorkflowNotFound() {
  return (
    <SiteLayout>
      <Container className="py-24 md:py-32">
        <h1 className="text-3xl font-semibold">This walkthrough link wasn’t found</h1>
        <p className="mt-4 text-muted">Open the full link from your message.</p>
      </Container>
    </SiteLayout>
  );
}
