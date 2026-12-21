import { ArrowLeft, ArrowRight, CalendarCheck2 } from "lucide-react";
import type { FormEvent, RefObject } from "react";
import { formatBookingTime } from "@/app/_components/booking/booking-format";
import { BookingFieldError } from "@/app/_components/booking/components/BookingFieldError";
import { SelectedSlotSummary } from "@/app/_components/booking/components/SelectedSlotSummary";
import { WeeklySlots } from "@/app/_components/booking/components/WeeklySlots";
import type { BookingAvailability } from "@/app/_components/booking/types";
import { Button } from "@/app/_components/ui/Button";
import type { WorkflowReviewDetails } from "@/contracts/workflow-review.contract";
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
  confirm,
  pending,
  confirmed,
}: {
  formId: string;
  heading: RefObject<HTMLHeadingElement | null>;
  step: "details" | "time";
  details: WorkflowReviewDetails;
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
  confirm: () => Promise<void>;
  pending: boolean;
  confirmed: string | null;
}) {
  if (confirmed) {
    return (
      <div className="booking-panel" id="booking-status">
        <div className="booking-shell assessment-book-receipt">
          <div className="assessment-book-receipt-status" role="status">
            <span className="assessment-book-receipt-mark">
              <CalendarCheck2 size={26} aria-hidden="true" />
            </span>
            <h2 ref={heading} tabIndex={-1}>
              Workflow Review booked
            </h2>
            <time dateTime={confirmed}>{formatBookingTime(confirmed, "Europe/London")}</time>
            <p>Check your inbox for the Google Calendar invitation and Google Meet link.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-panel assessment-book-panel">
      <ol className="assessment-book-steps" aria-label="Booking steps">
        <li aria-current={step === "details" ? "step" : undefined}>Your details</li>
        <li aria-current={step === "time" ? "step" : undefined}>Choose a time</li>
        <li>Confirm booking</li>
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

              return (
                <div key={field.name} className="booking-field">
                  <label htmlFor={id}>{field.label}</label>
                  <input
                    id={id}
                    name={field.name}
                    type={field.type}
                    autoComplete={field.autoComplete}
                    value={details[field.name]}
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    onChange={(event) => updateField(field.name, event.target.value)}
                  />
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
              disabled={submitting || pending}
              onClick={returnToDetails}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Edit your details
            </Button>
          </div>
          <div className="booking-shell assessment-book-calendar" inert={submitting || pending}>
            <WeeklySlots
              availability={availability}
              selected={selected}
              onSelect={selectSlot}
              onRetry={() => void refreshSlots()}
              message={null}
            />
          </div>
          {message && (
            <p className="assessment-book-notice" role="status">
              {message}
            </p>
          )}
          {selected && availability?.status === "available" && (
            <SelectedSlotSummary startsAt={selected} timeZone={availability.timeZone}>
              <Button
                className="booking-button assessment-book-primary"
                type="button"
                disabled={submitting}
                onClick={confirm}
              >
                {submitting
                  ? "Checking your booking…"
                  : pending
                    ? "Check booking"
                    : "Confirm free review"}
                {!submitting && <ArrowRight size={16} aria-hidden="true" />}
              </Button>
            </SelectedSlotSummary>
          )}
        </section>
      )}
    </div>
  );
}
