import type { Metadata } from "next";
import { WorkflowWalkthrough } from "./_components/workflow-walkthrough/WorkflowWalkthrough";
import { HANDOFF_FRAGMENT_INIT } from "./_components/handoff-fragment";
import { ServicesClosingCta } from "./_components/ServicesClosingCta";
import { ServicesOfferIntroduction } from "./_components/ServicesOfferIntroduction";
import { ServicesOpening } from "./_components/ServicesOpening";
import { WorkflowCosts } from "./_components/WorkflowCosts";
import { WorkflowHandoffs } from "./_components/WorkflowHandoffs";
import "./services-opening.css";
import "./services-orbit.css";
import "./services-handoffs.css";
import "./services-enquiry-frame.css";
import "./services-enquiry-request.css";
import "./services-operations-stage.css";
import "./services-operations-panels.css";
import "./services-operations-diagrams.css";
import "./services-shopping-stage.css";
import "./services-shopping-store.css";
import "./services-shopping-products.css";
import "./services-shopping-ending.css";
import "./services-workflow-costs.css";
import "./services-workflow-cost-motion.css";
import "./services-offer-layout.css";
import "./services-offer-routes.css";
import "./services-offer-flows.css";
import "./services-offer-motion.css";
import "./_components/enquiry-walkthrough/walkthrough-layout.css";
import "./_components/enquiry-walkthrough/application-panels.css";
import "./_components/enquiry-walkthrough/tracker-and-calendar.css";
import "./_components/enquiry-walkthrough/draft-and-review.css";
import "./_components/workflow-walkthrough/workflow-film.css";
import "./_components/business-walkthrough/business-apps.css";
import "./_components/business-walkthrough/business-inbox.css";
import "./_components/business-walkthrough/business-record.css";
import "./_components/business-walkthrough/business-review.css";
import "./_components/shopping-walkthrough/shopping-stage.css";
import "./_components/shopping-walkthrough/shopping-products.css";
import "./_components/shopping-walkthrough/shopping-chat.css";
import "./_components/shopping-walkthrough/shopping-lookup.css";
import "./_components/shopping-walkthrough/shopping-checkout.css";
import "./_components/shopping-walkthrough/shopping-motion.css";
import "./services-closing.css";

export const metadata: Metadata = {
  title: "Intelligent workflows",
  description: "Intelligent workflows that connect the tools your business already uses.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: HANDOFF_FRAGMENT_INIT }} />
      <ServicesOpening />
      <WorkflowHandoffs />
      <div className="services-workflow-transition site-full-bleed">
        <WorkflowCosts />
        <ServicesOfferIntroduction />
      </div>
      <WorkflowWalkthrough />
      <ServicesClosingCta />
    </>
  );
}
