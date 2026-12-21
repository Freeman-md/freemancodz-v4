import Link from "next/link";
import { WORKFLOW_REVIEW_BOOKING_PATH } from "@/contracts/workflow-review.contract";

export function ServicesClosingCta() {
  return (
    <section
      id="services-closing-cta"
      className="services-closing site-full-bleed"
      aria-labelledby="services-closing-title"
    >
      <div className="services-closing-inner">
        <div className="services-closing-content">
          <p className="services-closing-prompt">Sound familiar?</p>
          <h2 id="services-closing-title">Let’s look at where work gets held up.</h2>
          <div className="services-closing-copy">
            <p>
              Bring one process you’d like to make easier. We’ll walk through how it runs today and
              the tools your team uses.
            </p>
            <p>
              You’ll get a short written assessment of what’s worth changing. If there’s a fit and
              you’d like my help, I’ll send a separate proposal for paid implementation.
            </p>
          </div>
          <div className="services-closing-action">
            <Link
              href={WORKFLOW_REVIEW_BOOKING_PATH}
              className="home-action services-closing-booking"
              aria-describedby="services-closing-duration"
            >
              Book a free review <span aria-hidden="true">→</span>
            </Link>
            <p className="services-closing-duration" id="services-closing-duration">
              <mark>Free</mark>
              <span aria-hidden="true">·</span>
              <span>30-minute Workflow Review</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
