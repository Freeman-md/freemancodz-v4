import { ArrowLeft, ArrowRight } from "lucide-react";
import type { FormEvent, RefObject } from "react";
import { BookingFieldError } from "@/app/_components/booking/components/BookingFieldError";
import { SelectedSlotSummary } from "@/app/_components/booking/components/SelectedSlotSummary";
import { WeeklySlots } from "@/app/_components/booking/components/WeeklySlots";
import type { BookingAvailability } from "@/app/_components/booking/types";
import { Button } from "@/app/_components/ui/Button";
import {
  WORKFLOW_ASSESSMENT_PRICE,
  type WorkflowAssessmentDetails,
} from "@/contracts/workflow-assessment.contract";
import { fields, type FieldName } from "./assessment-booking-fields";

export function AssessmentBookingForm({
  formId,
  heading,
  step,
  details,
  errors,
  availability,
  selected,
  message,
  submitting,
  chooseTime,
  updateField,
  returnToDetails,
  selectSlot,
  refreshSlots,
  pay,
}: {
  formId: string;
  heading: RefObject<HTMLHeadingElement | null>;
  step: "details" | "time";
  details: WorkflowAssessmentDetails;
  errors: Partial<Record<FieldName, string>>;
  availability: BookingAvailability | null;
  selected: string | null;
  message: string | null;
  submitting: boolean;
  chooseTime: (event: FormEvent<HTMLFormElement>) => void;
  updateField: (name: FieldName, value: string) => void;
  returnToDetails: () => void;
  selectSlot: (startsAt: string) => void;
  refreshSlots: () => Promise<void>;
  pay: () => Promise<void>;
}) {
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
