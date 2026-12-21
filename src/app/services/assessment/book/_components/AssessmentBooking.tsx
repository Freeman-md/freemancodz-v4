"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import type { BookingAvailability } from "@/app/_components/booking/types";
import {
  type WorkflowReviewAvailability,
  workflowReviewDetailsSchema,
} from "@/contracts/workflow-review.contract";
import { fields, initialDetails, type FieldName } from "./assessment-booking-fields";
import { AssessmentBookingForm } from "./AssessmentBookingForm";
import { useWorkflowReview, type BookReview } from "./use-workflow-review";

type Step = "details" | "time";

export function AssessmentBooking({
  loadSlots,
  bookReview,
}: {
  loadSlots: () => Promise<WorkflowReviewAvailability>;
  bookReview: BookReview;
}) {
  const formId = useId();

  const heading = useRef<HTMLHeadingElement>(null);

  const focusHeading = useRef(false);

  const availabilityRequest = useRef(0);

  const [step, setStep] = useState<Step>("details");

  const [details, setDetails] = useState(initialDetails);

  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});

  const [availability, setAvailability] = useState<BookingAvailability | null>(null);

  const [selected, setSelected] = useState<string | null>(null);

  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (focusHeading.current) {
      heading.current?.focus();
      focusHeading.current = false;
    }
  }, [step]);

  const { submitting, pending, confirmed, confirm, resetAttempt } = useWorkflowReview({
    bookReview,
    details,
    selected,
    setMessage,
    onSlotTaken() {
      setSelected(null);
      setMessage("That time is no longer available. Please choose another.");
      void refreshSlots();
    },
  });

  useEffect(() => {
    if (confirmed) {
      heading.current?.focus();
    }
  }, [confirmed]);

  function showStep(next: Step) {
    focusHeading.current = true;
    setStep(next);
  }

  function updateField(name: FieldName, value: string) {
    resetAttempt();
    setDetails((current) => ({ ...current, [name]: value }));

    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }));
    }
  }

  async function refreshSlots() {
    const request = ++availabilityRequest.current;

    setAvailability(null);

    let result: WorkflowReviewAvailability;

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
      resetAttempt();
    }

    setAvailability(result.status === "available" ? result : { status: "unavailable" });
  }

  function chooseTime(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = workflowReviewDetailsSchema.safeParse(details);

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
    if (submitting || pending || selected === startsAt) {
      return;
    }

    setSelected(startsAt);
    setMessage(null);
    resetAttempt();
  }

  function returnToDetails() {
    ++availabilityRequest.current;
    showStep("details");
  }

  return (
    <AssessmentBookingForm
      formId={formId}
      heading={heading}
      step={step}
      details={details}
      errors={errors}
      availability={availability}
      selected={selected}
      message={message}
      submitting={submitting}
      chooseTime={chooseTime}
      updateField={updateField}
      returnToDetails={returnToDetails}
      selectSlot={selectSlot}
      refreshSlots={refreshSlots}
      confirm={confirm}
      pending={pending}
      confirmed={confirmed}
    />
  );
}
