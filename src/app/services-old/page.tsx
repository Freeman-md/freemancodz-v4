import type { Metadata } from "next";
import { ArrowDown } from "lucide-react";
import { ServiceIntro } from "@/app/_components/service/ServiceIntro";
import { OutreachStory } from "./_components/OutreachStory";
import { OutreachToolkitSignup } from "./_components/OutreachToolkitSignup";
import { ProspectOrbit } from "./_components/ProspectOrbit";
import { SCENE_FRAGMENT_INIT } from "./_components/scene-fragments";
import { WorkflowAssessment } from "./_components/WorkflowAssessment";
import { WorkflowUseCases } from "./_components/WorkflowUseCases";
import "./outreach.css";
import "./outreach-reveal.css";
import "./outreach-scenes.css";
import "./outreach-walkthrough.css";
import "./outreach-toolkit.css";
import "./workflow-use-cases.css";
import "./workflow-assessment.css";

const description =
  "I design intelligent workflows for the work your business does over and over. Start with what goes into reaching one prospective client.";

export const metadata: Metadata = {
  title: "Intelligent workflows",
  description,
  robots: { index: false, googleBot: { index: false } },
};

export default function ArchivedServicesPage() {
  return (
    <div className="outreach-page site-sections site-full-bleed">
      <script dangerouslySetInnerHTML={{ __html: SCENE_FRAGMENT_INIT }} />
      <section
        className="outreach-hero site-sections site-full-bleed"
        aria-labelledby="outreach-title"
      >
        <ProspectOrbit />

        <ServiceIntro id="outreach-title" title="One system for your prospects.">
          <div className="outreach-hero-actions">
            <a
              className="outreach-scroll"
              href="#streamline-outreach"
              aria-label="Scroll to streamline your outreach"
            >
              <ArrowDown size={15} aria-hidden="true" /> Scroll
            </a>
            <a className="outreach-assessment-jump" href="#workflow-assessment">
              Workflow Review
            </a>
          </div>
        </ServiceIntro>
      </section>

      <OutreachStory />
      <OutreachToolkitSignup />
      <WorkflowUseCases />
      <WorkflowAssessment />
    </div>
  );
}
