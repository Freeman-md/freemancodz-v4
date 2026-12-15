import Link from "next/link";
import {
  WORKFLOW_ASSESSMENT_PRICE,
  WORKFLOW_ASSESSMENT_SECTION,
  WORKFLOW_ASSESSMENT_TITLE,
} from "@/contracts/workflow-assessment.contract";

export function LandingOffers() {
  return (
    <section id="services" className="landing-offers" aria-labelledby="offers-heading">
      <div className="max-w-site mx-auto">
        <h2 id="offers-heading" className="text-display-l md:text-display-xl text-ink">
          Find the workflow worth improving next
        </h2>
        <Link className="landing-offer-link" href="/services">
          Explore my workflow services <span aria-hidden="true">→</span>
        </Link>
        <article className="landing-offer">
          <div className="landing-offer-copy">
            <h3 className="text-heading-xl text-ink">{WORKFLOW_ASSESSMENT_TITLE}</h3>
            <p className="text-body-l">
              We’ll look at how your business works and find three ways to spend less time on
              repetitive work.
            </p>
            <Link className="landing-offer-link" href={WORKFLOW_ASSESSMENT_SECTION}>
              Explore the assessment <span aria-hidden="true">→</span>
            </Link>
          </div>
          <dl className="landing-offer-facts text-body-m">
            <div>
              <dt>Session</dt>
              <dd>Up to 60 minutes</dd>
            </div>
            <div>
              <dt>What you get</dt>
              <dd>Three prioritised opportunities and a toolkit for each</dd>
            </div>
            <div>
              <dt>Price</dt>
              <dd>{WORKFLOW_ASSESSMENT_PRICE}</dd>
            </div>
          </dl>
        </article>
        <div className="landing-toolkit">
          <div>
            <h3 className="text-heading-l text-ink">Get the free Intelligent Outreach System</h3>
            <p className="text-body-m">
              Set up your own workflow for finding, qualifying and following up with prospects.
            </p>
          </div>
          <Link className="landing-offer-link" href="/services#outreach-toolkit">
            Sign up for the toolkit <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
