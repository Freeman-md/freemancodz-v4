import { track } from "@vercel/analytics";
import { useRef, useState } from "react";
import type {
  WorkflowReviewDetails,
  WorkflowReviewResult,
} from "@/contracts/workflow-review.contract";

export type BookReview = (input: unknown) => Promise<WorkflowReviewResult>;

export function useWorkflowReview({
  bookReview,
  details,
  selected,
  setMessage,
  onSlotTaken,
}: {
  bookReview: BookReview;
  details: WorkflowReviewDetails;
  selected: string | null;
  setMessage: (message: string | null) => void;
  onSlotTaken: () => void;
}) {
  const attempt = useRef<string | null>(null);

  const sending = useRef(false);

  const [submitting, setSubmitting] = useState(false);

  const [pending, setPending] = useState(false);

  const [confirmed, setConfirmed] = useState<string | null>(null);

  function resetAttempt() {
    attempt.current = null;
    setPending(false);
  }

  async function confirm() {
    if (!selected || sending.current || confirmed) {
      return;
    }

    attempt.current ??= crypto.randomUUID();
    sending.current = true;
    setSubmitting(true);
    setMessage(null);

    try {
      const result = await bookReview({
        ...details,
        startsAt: selected,
        attemptId: attempt.current,
      });

      switch (result.status) {
        case "confirmed":
          setConfirmed(result.startsAt);
          track("workflow_review_booked");
          break;
        case "slot_taken":
          resetAttempt();
          onSlotTaken();
          break;
        case "invalid_details":
          resetAttempt();
          setMessage("Please check your name and email address before trying again.");
          break;
        case "denied":
          setMessage("You’ve reached the booking limit. Please email me for help.");
          break;
        case "invitation_pending":
        case "booking_pending":
          setPending(true);
          setMessage("Your booking is still being confirmed. Try again to check the same booking.");
          break;
        case "unavailable":
          setMessage("I couldn’t check your booking right now. Try again in a moment.");
          break;
      }
    } catch {
      setPending(true);
      setMessage("Your booking status is unavailable. Try again to check the same booking.");
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  }

  return { submitting, pending, confirmed, confirm, resetAttempt };
}
