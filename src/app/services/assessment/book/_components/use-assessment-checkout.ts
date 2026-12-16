import { useEffect, useRef, useState } from "react";
import type {
  WorkflowAssessmentBookingResult,
  WorkflowAssessmentDetails,
} from "@/contracts/workflow-assessment.contract";

const unavailableMessage = "We couldn’t open Stripe Checkout. Try again in a moment.";

type CheckoutAttempt = { id: string; beganAt: number };

export type StartAssessmentCheckout = (
  input: unknown,
  attemptStartedAt: unknown,
) => Promise<WorkflowAssessmentBookingResult>;

export function useAssessmentCheckout({
  startCheckout,
  details,
  selected,
  setMessage,
  onSlotTaken,
}: {
  startCheckout: StartAssessmentCheckout;
  details: WorkflowAssessmentDetails;
  selected: string | null;
  setMessage: (message: string | null) => void;
  onSlotTaken: () => void;
}) {
  const checkoutAttempt = useRef<CheckoutAttempt | null>(null);

  const openingCheckout = useRef(false);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function restoreCheckoutButton(event: PageTransitionEvent) {
      if (event.persisted && openingCheckout.current) {
        openingCheckout.current = false;
        setSubmitting(false);
      }
    }

    window.addEventListener("pageshow", restoreCheckoutButton);

    return () => window.removeEventListener("pageshow", restoreCheckoutButton);
  }, []);

  function resetCheckoutAttempt() {
    checkoutAttempt.current = null;
  }

  function isOpeningCheckout() {
    return openingCheckout.current;
  }

  async function pay() {
    if (!selected || openingCheckout.current) {
      return;
    }

    const attempt = checkoutAttempt.current ?? { id: crypto.randomUUID(), beganAt: Date.now() };

    checkoutAttempt.current = attempt;
    openingCheckout.current = true;
    setSubmitting(true);
    setMessage(null);

    let redirecting = false;

    try {
      const result = await startCheckout(
        { ...details, startsAt: selected, attemptId: attempt.id },
        attempt.beganAt,
      );

      switch (result.status) {
        case "checkout":
          window.location.assign(result.url);
          redirecting = true;
          break;
        case "slot_taken":
          resetCheckoutAttempt();
          onSlotTaken();
          break;
        case "invalid_details":
          resetCheckoutAttempt();
          setMessage(
            "This booking attempt has expired or some details need checking. You can try again or edit your details.",
          );
          break;
        case "booking_pending":
        case "unavailable":
          setMessage(unavailableMessage);
          break;
        case "denied":
          setMessage("Checkout is unavailable here. Email me for help booking.");
          break;
      }
    } catch {
      setMessage(unavailableMessage);
    } finally {
      if (!redirecting) {
        openingCheckout.current = false;
        setSubmitting(false);
      }
    }
  }

  return { submitting, pay, resetCheckoutAttempt, isOpeningCheckout };
}
