"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import type { BookingAvailability } from "@/app/_components/booking/types";
import {
  type WorkflowAssessmentAvailability,
  workflowAssessmentDetailsSchema,
} from "@/contracts/workflow-assessment.contract";
import { fields, initialDetails, type FieldName } from "./assessment-booking-fields";
import { AssessmentBookingForm } from "./AssessmentBookingForm";
import { useAssessmentCheckout, type StartAssessmentCheckout } from "./use-assessment-checkout";

type Step = "details" | "time";

export function AssessmentBooking({
  loadSlots,
  startCheckout,
}: {
  loadSlots: () => Promise<WorkflowAssessmentAvailability>;
  startCheckout: StartAssessmentCheckout;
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

  const { submitting, pay, resetCheckoutAttempt, isOpeningCheckout } = useAssessmentCheckout({
    startCheckout,
    details,
    selected,
    setMessage,
    onSlotTaken() {
      setSelected(null);
      setMessage("That time is no longer available. Please choose another.");
      void refreshSlots();
    },
  });

  function showStep(next: Step) {
    focusHeading.current = true;
    setStep(next);
  }

  function updateField(name: FieldName, value: string) {
    resetCheckoutAttempt();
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
      resetCheckoutAttempt();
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
    if (isOpeningCheckout() || selected === startsAt) {
      return;
    }

    setSelected(startsAt);
    setMessage(null);
    resetCheckoutAttempt();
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
      pay={pay}
    />
  );
}
