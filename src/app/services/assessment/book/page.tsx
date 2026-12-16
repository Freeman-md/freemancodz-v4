import { ArrowLeft, CalendarDays, Clock3, ListChecks } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import {
  assessmentCheckoutIdSchema,
  WORKFLOW_ASSESSMENT_PRICE,
  WORKFLOW_ASSESSMENT_SECTION,
  WORKFLOW_ASSESSMENT_TITLE,
} from "@/contracts/workflow-assessment.contract";
import {
  getLocalAssessmentOrigin,
  isAssessmentBookingReady,
  isVercelRuntime,
} from "@/infrastructure/config/env";
import { AssessmentBooking } from "./_components/AssessmentBooking";
import { AssessmentCheckoutStatus } from "./_components/AssessmentCheckoutStatus";
import { getAssessmentReceipt, loadAssessmentSlots, startAssessmentCheckout } from "./actions";
import "@/app/_components/booking/booking.css";
import "./assessment-booking.css";

export const metadata: Metadata = {
  title: `Book a ${WORKFLOW_ASSESSMENT_TITLE}`,
  robots: { index: false, follow: false },
  referrer: "strict-origin",
};

const contact = "mailto:freemanmadudili@gmail.com?subject=Workflow%20assessment";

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
          href={legacy ? "/services" : WORKFLOW_ASSESSMENT_SECTION}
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
    isAssessmentBookingReady() &&
    (isVercelRuntime() || getLocalAssessmentOrigin()?.host === (await headers()).get("host"));

  return (
    <div className="assessment-book">
      <header className="assessment-book-header">
        <Link className="assessment-book-back" href={WORKFLOW_ASSESSMENT_SECTION}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to services
        </Link>
        <h1>{WORKFLOW_ASSESSMENT_TITLE}</h1>
        <p>Tell me a little about your business, then choose a time for us to talk.</p>
      </header>
      {params.checkout === "cancelled" && (
        <p className="assessment-book-notice" role="status">
          You left Stripe Checkout. If you paid, <a href={contact}>email me</a> before trying again.
        </p>
      )}
      <div className="assessment-book-layout">
        {bookingReady ? (
          <AssessmentBooking
            loadSlots={loadAssessmentSlots}
            startCheckout={startAssessmentCheckout}
          />
        ) : (
          <section className="assessment-book-info" aria-labelledby="assessment-book-unavailable">
            <h2 id="assessment-book-unavailable">Online booking is unavailable</h2>
            <p>
              <a href={contact}>Email me about an assessment.</a>
            </p>
          </section>
        )}
        <aside className="assessment-book-info" aria-label="What your assessment includes">
          <div className="assessment-book-price">
            <strong>{WORKFLOW_ASSESSMENT_PRICE}</strong>
            <span>One payment</span>
          </div>
          <ul>
            <li>
              <Clock3 size={19} aria-hidden="true" />
              <span>Up to 60 minutes with me on Google Meet.</span>
            </li>
            <li>
              <ListChecks size={19} aria-hidden="true" />
              <span>
                Three priorities for your business and an implementation toolkit for each.
              </span>
            </li>
            <li>
              <CalendarDays size={19} aria-hidden="true" />
              <span>Delivered within 24–48 hours after we meet.</span>
            </li>
          </ul>
          <p>No documents or prep needed.</p>
        </aside>
      </div>
      <p className="assessment-book-help">
        Questions about your booking? <a href={contact}>Email me</a>.
      </p>
    </div>
  );
}
