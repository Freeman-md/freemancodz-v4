import Link from "next/link";
import {
  WORKFLOW_REVIEW_BOOKING_PATH,
  WORKFLOW_REVIEW_TITLE,
} from "@/contracts/workflow-review.contract";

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
            <h3 className="text-heading-xl text-ink">{WORKFLOW_REVIEW_TITLE}</h3>
            <p className="text-body-l">
              Bring one process you’d like to make easier. We’ll look at how it runs and where to
              start.
            </p>
            <Link className="landing-offer-link" href={WORKFLOW_REVIEW_BOOKING_PATH}>
              Book a free review <span aria-hidden="true">→</span>
            </Link>
          </div>
          <dl className="landing-offer-facts text-body-m">
            <div>
              <dt>Session</dt>
              <dd>30 minutes on Google Meet</dd>
            </div>
            <div>
              <dt>What you get</dt>
              <dd>A short written assessment of what’s worth changing</dd>
            </div>
            <div>
              <dt>Price</dt>
              <dd>Free</dd>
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
          <Link className="landing-offer-link" href="/services-old#outreach-toolkit">
            Sign up for the toolkit <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
