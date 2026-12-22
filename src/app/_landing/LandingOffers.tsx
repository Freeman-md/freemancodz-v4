import Link from "next/link";
import { WORKFLOW_REVIEW_BOOKING_PATH } from "@/contracts/workflow-review.contract";
import { LandingFlow } from "./LandingFlow";

export function LandingOffers() {
  return (
    <section id="services" className="landing-offers" aria-labelledby="offers-heading">
      <div className="max-w-site mx-auto landing-offer">
        <div className="landing-offer-copy">
          <h2 id="offers-heading" className="text-display-l md:text-display-xl text-ink">
            Make your tools work together.
          </h2>
          <p className="text-body-l">
            Freemancodz helps you spend less time moving information and more time helping
            customers.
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
        <LandingFlow />
      </div>
    </section>
  );
}
