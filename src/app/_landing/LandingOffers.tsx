import Link from "next/link";
import { WORKFLOW_REVIEW_BOOKING_PATH } from "@/contracts/workflow-review.contract";

export function LandingOffers() {
  return (
    <section id="services" className="landing-offers" aria-labelledby="offers-heading">
      <div className="max-w-site mx-auto landing-offer">
        <div className="landing-offer-copy">
          <h2 id="offers-heading" className="text-display-l md:text-display-xl text-ink">
            Make your tools work together.
          </h2>
          <p className="text-body-l">
            Spend less time moving information and more time helping customers.
          </p>
          <p className="landing-offer-detail text-body-m">
            <strong>Free · 30 minutes</strong> — plus a short written assessment.
          </p>
          <div className="landing-offer-actions">
            <Link className="landing-offer-primary" href={WORKFLOW_REVIEW_BOOKING_PATH}>
              Book a free review <span aria-hidden="true">→</span>
            </Link>
            <Link className="landing-offer-link" href="/services">
              Explore services <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <div
          className="landing-flow"
          aria-label="An enquiry arrives, is logged, and becomes a reply ready for review."
        >
          <div className="landing-flow-step">
            <span>01</span>
            <strong>Enquiry arrives</strong>
            <small>New customer message</small>
          </div>
          <div className="landing-flow-step">
            <span>02</span>
            <strong>Details logged</strong>
            <small>Added to your tracker</small>
          </div>
          <div className="landing-flow-step">
            <span>03</span>
            <strong>Reply ready</strong>
            <small>For your review</small>
          </div>
        </div>
      </div>
    </section>
  );
}
