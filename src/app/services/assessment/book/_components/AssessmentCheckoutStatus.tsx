"use client";

import { CalendarCheck2 } from "lucide-react";
import { useEffect, useState } from "react";
import { formatBookingTime } from "@/app/_components/booking/booking-format";
import { Button } from "@/app/_components/ui/Button";
import type { WorkflowAssessmentReceipt } from "@/contracts/workflow-assessment.contract";

const pollInterval = 2_000;

const checksPerAttempt = 15;

const pending = new Set<WorkflowAssessmentReceipt["status"]>([
  "checking",
  "payment_received",
  "refund_pending",
]);

export function AssessmentCheckoutStatus({
  sessionId,
  legacy,
  contact,
  checkReceipt,
}: {
  sessionId?: string;
  legacy: boolean;
  contact: string;
  checkReceipt: (id: string, legacy: boolean) => Promise<WorkflowAssessmentReceipt>;
}) {
  const [receipt, setReceipt] = useState<WorkflowAssessmentReceipt>({
    status: sessionId ? "checking" : "unavailable",
  });

  const [attempt, setAttempt] = useState(0);

  const [checking, setChecking] = useState(Boolean(sessionId));

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    let active = true;

    let timer: ReturnType<typeof setTimeout> | undefined;

    async function refresh(id: string, remaining: number) {
      let result: WorkflowAssessmentReceipt;

      try {
        result = await checkReceipt(id, legacy);
      } catch {
        result = { status: "unavailable" };
      }

      if (!active) {
        return;
      }

      setReceipt(result);
      if (pending.has(result.status) && remaining > 1) {
        timer = setTimeout(() => void refresh(id, remaining - 1), pollInterval);
      } else {
        setChecking(false);
      }
    }

    void refresh(sessionId, checksPerAttempt);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [sessionId, legacy, checkReceipt, attempt]);

  const status = receipt.status;

  let title: string;

  let description: string;

  switch (status) {
    case "confirmed":
      title = legacy ? "Booking confirmed" : "Assessment booked";
      description = "Check your inbox for the Google Calendar invitation and Google Meet link.";
      break;
    case "payment_received":
      title = "Payment received";
      description = "Your appointment is being confirmed. You can check back here for an update.";
      break;
    case "refund_pending":
      title = "Refund in progress";
      description = "Your appointment couldn’t be confirmed. Your refund is being arranged.";
      break;
    case "refunded":
      title = "Payment refunded";
      description = "If the appointment is still in your calendar, email me to confirm.";
      break;
    case "unavailable":
      title = "Booking status unavailable";
      description = "I couldn’t verify this checkout. If you paid, email me before trying again.";
      break;
    case "checking":
      title = checking ? "Checking your payment…" : "Waiting for payment confirmation";
      description = "Check your payment status before starting another checkout.";
      break;
  }

  const retry = sessionId && !checking && (pending.has(status) || status === "unavailable");

  return (
    <div className="booking-panel" id="booking-status" tabIndex={-1}>
      <div className="booking-shell assessment-book-receipt">
        <div className="assessment-book-receipt-status" role="status" aria-atomic="true">
          {receipt.status === "confirmed" && (
            <span className="assessment-book-receipt-mark">
              <CalendarCheck2 size={26} aria-hidden="true" />
            </span>
          )}
          <h1>{title}</h1>
          {receipt.status === "confirmed" && receipt.startsAt && (
            <time dateTime={receipt.startsAt}>
              {formatBookingTime(receipt.startsAt, "Europe/London")}
            </time>
          )}
          <p>{description}</p>
          {receipt.status === "confirmed" && !legacy && (
            <p>
              I’ll send your three priorities and implementation toolkits within 24–48 hours after
              we meet.
            </p>
          )}
        </div>
        <div className="assessment-book-receipt-actions">
          {retry && (
            <Button
              className="booking-button assessment-book-primary"
              type="button"
              onClick={() => {
                setChecking(true);
                setAttempt((current) => current + 1);
              }}
            >
              Check again
            </Button>
          )}
          <a href={contact} className="assessment-book-contact">
            Email me for help
          </a>
        </div>
      </div>
    </div>
  );
}
