import { ArrowLeft, Clock3, FileText, ListChecks } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { assessmentCheckoutIdSchema } from "@/contracts/workflow-assessment.contract";
import {
  WORKFLOW_REVIEW_OFFER,
  WORKFLOW_REVIEW_SECTION,
  WORKFLOW_REVIEW_TITLE,
} from "@/contracts/workflow-review.contract";
import {
  getLocalWorkflowReviewOrigin,
  isWorkflowReviewReady,
  isVercelRuntime,
} from "@/infrastructure/config/env";
import { AssessmentBooking } from "./_components/AssessmentBooking";
import { AssessmentCheckoutStatus } from "./_components/AssessmentCheckoutStatus";
import { bookWorkflowReview, getAssessmentReceipt, loadReviewSlots } from "./actions";
import "@/app/_components/booking/booking.css";
import "./assessment-booking.css";

export const metadata: Metadata = {
  title: `Book a ${WORKFLOW_REVIEW_TITLE}`,
  robots: { index: false, follow: false },
  referrer: "strict-origin",
};

const contact = "mailto:freemanmadudili@gmail.com?subject=Workflow%20Review";

export default async function WorkflowAssessmentBookingPage({
  searchParams,
}: {
  searchParams: Promise<{
    checkout?: string | string[];
    session_id?: string | string[];
    legacy?: string | string[];
  }>;
}) {
  const params = await searchParams;

  if (params.checkout === "returned") {
    const legacy = params.legacy === "1";

    const sessionId = assessmentCheckoutIdSchema.safeParse(params.session_id).data;

    return (
      <div className="assessment-book assessment-book-return">
        <Link
          className="assessment-book-back"
          href={legacy ? "/services" : WORKFLOW_REVIEW_SECTION}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to services
        </Link>
        <AssessmentCheckoutStatus
          key={`${legacy}-${sessionId ?? ""}`}
          sessionId={sessionId}
          legacy={legacy}
          contact={legacy ? "mailto:freemanmadudili@gmail.com" : contact}
          checkReceipt={getAssessmentReceipt}
        />
      </div>
    );
  }

  const bookingReady =
    isWorkflowReviewReady() &&
    (isVercelRuntime() || getLocalWorkflowReviewOrigin()?.host === (await headers()).get("host"));

  return (
    <div className="assessment-book">
      <header className="assessment-book-header">
        <Link className="assessment-book-back" href={WORKFLOW_REVIEW_SECTION}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to services
        </Link>
        <h1>{WORKFLOW_REVIEW_TITLE}</h1>
        <p>
          Bring one process you’d like to make easier. We’ll look at how it runs and the tools your
          team uses.
        </p>
      </header>
      {params.checkout === "cancelled" && (
        <p className="assessment-book-notice" role="status">
          You left Stripe Checkout. If you paid, <a href={contact}>email me</a> before trying again.
        </p>
      )}
      <div className="assessment-book-layout">
        {bookingReady ? (
          <AssessmentBooking loadSlots={loadReviewSlots} bookReview={bookWorkflowReview} />
        ) : (
          <section className="assessment-book-info" aria-labelledby="assessment-book-unavailable">
            <h2 id="assessment-book-unavailable">Online booking is unavailable</h2>
            <p>
              <a href={contact}>Email me about a Workflow Review.</a>
            </p>
          </section>
        )}
        <aside className="assessment-book-info" aria-label="What your review includes">
          <div className="assessment-book-price">
            <strong>{WORKFLOW_REVIEW_OFFER}</strong>
          </div>
          <ul>
            <li>
              <Clock3 size={19} aria-hidden="true" />
              <span>30 minutes with me on Google Meet.</span>
            </li>
            <li>
              <ListChecks size={19} aria-hidden="true" />
              <span>Bring one process and be ready to talk through the tools you use.</span>
            </li>
            <li>
              <FileText size={19} aria-hidden="true" />
              <span>You’ll get a short written assessment of what’s worth changing.</span>
            </li>
          </ul>
          <p>
            If you’d like help afterwards, I’ll send a separate proposal for paid implementation.
          </p>
        </aside>
      </div>
      <p className="assessment-book-help">
        Questions about your booking? <a href={contact}>Email me</a>.
      </p>
    </div>
  );
}
