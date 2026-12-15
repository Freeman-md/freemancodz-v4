"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { BookingFieldError } from "@/app/_components/booking/components/BookingFieldError";
import { SelectedSlotSummary } from "@/app/_components/booking/components/SelectedSlotSummary";
import { WeeklySlots } from "@/app/_components/booking/components/WeeklySlots";
import type { BookingAvailability } from "@/app/_components/booking/types";
import { Button } from "@/app/_components/ui/Button";
import {
  WORKFLOW_ASSESSMENT_PRICE,
  type WorkflowAssessmentAvailability,
  type WorkflowAssessmentBookingResult,
  type WorkflowAssessmentDetails,
  workflowAssessmentDetailsSchema,
} from "@/contracts/workflow-assessment.contract";

type FieldName = keyof WorkflowAssessmentDetails;

const fields: {
  name: FieldName;
  label: string;
  optional?: boolean;
  multiline?: boolean;
  autoComplete?: string;
  type?: "email";
  inputMode?: "url";
}[] = [
  { name: "name", label: "Full name", autoComplete: "name" },
  { name: "email", label: "Email address", type: "email", autoComplete: "email" },
  { name: "businessName", label: "Business name", autoComplete: "organization" },
  { name: "website", label: "Website", autoComplete: "url", inputMode: "url", optional: true },
  { name: "industry", label: "Industry" },
  { name: "businessDescription", label: "What does your business do?", multiline: true },
  { name: "challenge", label: "What would you like to improve?", optional: true, multiline: true },
];

const initialDetails: WorkflowAssessmentDetails = {
  name: "",
  email: "",
  businessName: "",
  website: "",
  industry: "",
  businessDescription: "",
  challenge: "",
};

const unavailableMessage = "We couldn’t open Stripe Checkout. Try again in a moment.";

type Step = "details" | "time";

type CheckoutAttempt = { id: string; beganAt: number };

export function AssessmentBooking({
  loadSlots,
  startCheckout,
}: {
  loadSlots: () => Promise<WorkflowAssessmentAvailability>;
  startCheckout: (
    input: unknown,
    attemptStartedAt: unknown,
  ) => Promise<WorkflowAssessmentBookingResult>;
}) {
  const formId = useId();

  const heading = useRef<HTMLHeadingElement>(null);

  const focusHeading = useRef(false);

  const availabilityRequest = useRef(0);

  const checkoutAttempt = useRef<CheckoutAttempt | null>(null);

  const openingCheckout = useRef(false);

  const [step, setStep] = useState<Step>("details");

  const [details, setDetails] = useState(initialDetails);

  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});

  const [availability, setAvailability] = useState<BookingAvailability | null>(null);

  const [selected, setSelected] = useState<string | null>(null);

  const [message, setMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (focusHeading.current) {
      heading.current?.focus();
      focusHeading.current = false;
    }
  }, [step]);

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

  function showStep(next: Step) {
    focusHeading.current = true;
    setStep(next);
  }

  function updateField(name: FieldName, value: string) {
    checkoutAttempt.current = null;
    setDetails((current) => ({ ...current, [name]: value }));

    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }));
    }
  }

  async function refreshSlots() {
    const request = ++availabilityRequest.current;

    setAvailability(null);

    let result: WorkflowAssessmentAvailability;

    try {
      result = await loadSlots();
    } catch {
      result = { status: "unavailable" };
    }

    if (request !== availabilityRequest.current) {
      return;
    }

    if (result.status === "denied") {
      setAvailability({
        status: "blocked",
        message: "We couldn’t load available times here. Email me for help booking.",
      });

      return;
    }

    if (
      result.status === "available" &&
      selected &&
      !result.days.some((day) => day.starts.includes(selected))
    ) {
      setSelected(null);
      checkoutAttempt.current = null;
    }

    setAvailability(result.status === "available" ? result : { status: "unavailable" });
  }

  function chooseTime(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = workflowAssessmentDetailsSchema.safeParse(details);

    if (!parsed.success) {
      const fieldErrors: Partial<Record<FieldName, string>> = {};

      for (const field of fields) {
        const issue = parsed.error.issues.find((entry) => entry.path[0] === field.name);

        fieldErrors[field.name] = issue?.message;
      }

      setErrors(fieldErrors);
      const first = fields.find((field) => fieldErrors[field.name]);

      if (first) {
        document.getElementById(`${formId}-${first.name}`)?.focus();
      }

      return;
    }

    setDetails(parsed.data);
    setErrors({});
    setMessage(null);
    showStep("time");
    void refreshSlots();
  }

  function selectSlot(startsAt: string) {
    if (openingCheckout.current || selected === startsAt) {
      return;
    }

    setSelected(startsAt);
    setMessage(null);
    checkoutAttempt.current = null;
  }

  function returnToDetails() {
    ++availabilityRequest.current;
    showStep("details");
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
          checkoutAttempt.current = null;
          setSelected(null);
          setMessage("That time is no longer available. Please choose another.");
          void refreshSlots();
          break;
        case "invalid_details":
          checkoutAttempt.current = null;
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

  return (
    <div className="booking-panel assessment-book-panel">
      <ol className="assessment-book-steps" aria-label="Booking steps">
        <li aria-current={step === "details" ? "step" : undefined}>Your details</li>
        <li aria-current={step === "time" ? "step" : undefined}>Choose a time</li>
        <li>Stripe checkout</li>
      </ol>
      {step === "details" ? (
        <form className="booking-shell assessment-book-form" onSubmit={chooseTime} noValidate>
          <h2 ref={heading} tabIndex={-1}>
            Your details
          </h2>
          <div className="assessment-book-fields">
            {fields.map((field) => {
              const id = `${formId}-${field.name}`;

              const error = errors[field.name];

              const attributes = {
                id,
                name: field.name,
                value: details[field.name],
                required: !field.optional,
                "aria-invalid": error ? true : undefined,
                "aria-describedby": error ? `${id}-error` : undefined,
              };

              return (
                <div
                  key={field.name}
                  className={`booking-field${field.multiline ? " assessment-book-wide" : ""}`}
                >
                  <label htmlFor={id}>
                    {field.label}
                    {field.optional && <span className="booking-optional"> (optional)</span>}
                  </label>
                  {field.multiline ? (
                    <textarea
                      {...attributes}
                      rows={2}
                      onChange={(event) => updateField(field.name, event.target.value)}
                    />
                  ) : (
                    <input
                      {...attributes}
                      type={field.type ?? "text"}
                      inputMode={field.inputMode}
                      autoComplete={field.autoComplete}
                      onChange={(event) => updateField(field.name, event.target.value)}
                    />
                  )}
                  <BookingFieldError id={`${id}-error`} message={error} />
                </div>
              );
            })}
          </div>
          <Button className="booking-button assessment-book-primary" type="submit">
            See available times <ArrowRight size={16} aria-hidden="true" />
          </Button>
        </form>
      ) : (
        <section className="assessment-book-times" aria-labelledby={`${formId}-time`}>
          <div className="assessment-book-time-header">
            <h2 id={`${formId}-time`} ref={heading} tabIndex={-1}>
              Choose a time
            </h2>
            <Button
              className="booking-button booking-button-quiet"
              type="button"
              disabled={submitting}
              onClick={returnToDetails}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Edit your details
            </Button>
          </div>
          <div className="booking-shell assessment-book-calendar" inert={submitting}>
            <WeeklySlots
              availability={availability}
              selected={selected}
              onSelect={selectSlot}
              onRetry={() => void refreshSlots()}
              message={message}
            />
          </div>
          {selected && availability?.status === "available" && (
            <SelectedSlotSummary startsAt={selected} timeZone={availability.timeZone}>
              <Button
                className="booking-button assessment-book-primary"
                type="button"
                disabled={submitting}
                onClick={pay}
              >
                {submitting
                  ? "Opening Stripe Checkout…"
                  : `Pay ${WORKFLOW_ASSESSMENT_PRICE} with Stripe`}
                {!submitting && <ArrowRight size={16} aria-hidden="true" />}
              </Button>
            </SelectedSlotSummary>
          )}
        </section>
      )}
    </div>
  );
}
