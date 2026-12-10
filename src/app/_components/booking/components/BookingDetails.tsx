import { useEffect, useId, useRef, type FormEvent } from "react";
import { BOOKING_FIELD_LIMITS, type BookingDetailsValues } from "@/contracts/booking.contract";
import type { BookingDetailsErrors, BookingField } from "../types";
import { BookingFieldError } from "./BookingFieldError";

type BookingDetailsProps = {
  formId: string;
  includeNote: boolean;
  values: BookingDetailsValues;
  errors: BookingDetailsErrors;
  onChange: (field: BookingField, value: string) => void;
  onSubmit: (values: BookingDetailsValues) => BookingField | undefined;
  durationMinutes: number;
  isBooking: boolean;
  locked: boolean;
  bookingError: string | null;
};

export function BookingDetails({
  formId,
  includeNote,
  values,
  errors,
  onChange,
  onSubmit,
  durationMinutes,
  isBooking,
  locked,
  bookingError,
}: BookingDetailsProps) {
  const id = useId();

  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;

    const data = new FormData(form);

    const invalidField = onSubmit({
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      note: String(data.get("note") ?? ""),
    });

    const input = invalidField && form.elements.namedItem(invalidField);

    if (input instanceof HTMLElement) {
      input.focus();
    }
  }

  return (
    <form
      className="booking-details-form"
      id={formId}
      aria-labelledby={`${id}-heading`}
      aria-busy={isBooking}
      noValidate
      onSubmit={handleSubmit}
    >
      <h3 id={`${id}-heading`} ref={heading} tabIndex={-1}>
        Your details
      </h3>
      <p className="booking-details-intro">
        A little context for our {durationMinutes}-minute call. Required fields are marked *.
      </p>
      <fieldset className="booking-details-fields" disabled={locked}>
        <div className="booking-field">
          <label htmlFor={`${id}-name`}>Name *</label>
          <input
            id={`${id}-name`}
            name="name"
            autoComplete="name"
            required
            maxLength={BOOKING_FIELD_LIMITS.name}
            value={values.name}
            onChange={(event) => onChange("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${id}-name-error` : undefined}
          />
          <BookingFieldError id={`${id}-name-error`} message={errors.name} />
        </div>
        <div className="booking-field">
          <label htmlFor={`${id}-email`}>Email *</label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={BOOKING_FIELD_LIMITS.email}
            value={values.email}
            onChange={(event) => onChange("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${id}-email-error` : undefined}
          />
          <BookingFieldError id={`${id}-email-error`} message={errors.email} />
        </div>
        {includeNote && (
          <div className="booking-field">
            <label htmlFor={`${id}-note`}>
              Note <span className="booking-optional">(optional)</span>
            </label>
            <textarea
              id={`${id}-note`}
              name="note"
              rows={3}
              value={values.note}
              maxLength={BOOKING_FIELD_LIMITS.note}
              onChange={(event) => onChange("note", event.target.value)}
              placeholder="What would you like to discuss?"
              aria-invalid={Boolean(errors.note)}
              aria-describedby={errors.note ? `${id}-note-error` : undefined}
            />
            <BookingFieldError id={`${id}-note-error`} message={errors.note} />
          </div>
        )}
      </fieldset>
      {isBooking && (
        <p className="booking-details-notice" role="status">
          Confirming your booking…
        </p>
      )}
      <BookingFieldError message={bookingError} />
    </form>
  );
}
