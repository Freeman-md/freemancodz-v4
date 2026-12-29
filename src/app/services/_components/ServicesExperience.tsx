import { WorkflowWalkthrough } from "./workflow-walkthrough/WorkflowWalkthrough";
import { HANDOFF_FRAGMENT_INIT } from "./handoff-fragment";
import { ServicesClosingCta } from "./ServicesClosingCta";
import { ServicesOfferIntroduction } from "./ServicesOfferIntroduction";
import { ServicesOpening } from "./ServicesOpening";
import { WorkflowCosts } from "./WorkflowCosts";
import { WorkflowHandoffs } from "./WorkflowHandoffs";
import "../services-opening.css";
import "../services-orbit.css";
import "../services-handoffs.css";
import "../services-enquiry-frame.css";
import "../services-enquiry-request.css";
import "../services-operations-stage.css";
import "../services-operations-panels.css";
import "../services-operations-diagrams.css";
import "../services-shopping-stage.css";
import "../services-shopping-store.css";
import "../services-shopping-products.css";
import "../services-shopping-ending.css";
import "../services-workflow-costs.css";
import "../services-workflow-cost-motion.css";
import "../services-offer-layout.css";
import "../services-offer-routes.css";
import "../services-offer-flows.css";
import "../services-offer-motion.css";
import "./enquiry-walkthrough/walkthrough-layout.css";
import "./enquiry-walkthrough/application-panels.css";
import "./enquiry-walkthrough/tracker-and-calendar.css";
import "./enquiry-walkthrough/draft-and-review.css";
import "./workflow-walkthrough/workflow-film.css";
import "./business-walkthrough/business-apps.css";
import "./business-walkthrough/business-inbox.css";
import "./business-walkthrough/business-record.css";
import "./business-walkthrough/business-review.css";
import "./shopping-walkthrough/shopping-stage.css";
import "./shopping-walkthrough/shopping-products.css";
import "./shopping-walkthrough/shopping-chat.css";
import "./shopping-walkthrough/shopping-lookup.css";
import "./shopping-walkthrough/shopping-checkout.css";
import "./shopping-walkthrough/shopping-motion.css";
import "../services-closing.css";

export function ServicesExperience() {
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
