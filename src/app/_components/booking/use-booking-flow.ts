import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  bookingDetailsSchema,
  type BookingDetailsValues,
  type BookingRequest,
} from "@/contracts/booking.contract";
import type {
  BookingActions,
  BookingAvailability,
  BookingDetailsErrors,
  BookingField,
  BookingResult,
  BookingStep,
} from "./types";

function fetchAvailability(loadSlots: BookingActions["loadSlots"]) {
  return loadSlots().catch(() => ({ status: "unavailable" }) as const);
}

export function useBookingFlow({ loadSlots, submitBooking }: BookingActions) {
  const [availability, setAvailability] = useState<BookingAvailability | null>(null);

  const [selected, setSelected] = useState<string | null>(null);

  const [showDetails, setShowDetails] = useState(false);

  const [stepDirection, setStepDirection] = useState<-1 | 1>(1);

  const [details, setDetails] = useState<BookingDetailsValues>({ name: "", email: "", note: "" });

  const [errors, setErrors] = useState<BookingDetailsErrors>({});

  const [result, setResult] = useState<BookingResult | null>(null);

  const [isBooking, setIsBooking] = useState(false);

  const sending = useRef(false);

  const submittedRequest = useRef<{ booking: BookingRequest; startedAt: number }>(null);

  const booking = result && "startsAt" in result ? result : null;

  const step: BookingStep = booking ? "confirmation" : showDetails ? "details" : "slots";

  const needsRetry = result?.status === "booking_pending";

  const slotTaken = result?.status === "slot_taken";

  const locked = isBooking || needsRetry;

  const bookingError =
    result && "message" in result && result.message
      ? result.message
      : slotTaken
        ? "That time is no longer available. Choose another slot."
        : needsRetry
          ? "We couldn’t confirm the booking yet. Retry to check the same booking."
          : null;

  useEffect(() => {
    let active = true;

    void fetchAvailability(loadSlots).then((next) => {
      if (active) {
        setAvailability(next);
      }
    });

    return () => {
      active = false;
    };
  }, [loadSlots]);

  function refreshSlots() {
    setAvailability(null);

    return fetchAvailability(loadSlots).then(setAvailability);
  }

  function selectSlot(startsAt: string | null) {
    setSelected(startsAt);
    setResult(null);
  }

  function openDetails() {
    setErrors({});
    setResult(null);
    setStepDirection(1);
    setShowDetails(true);
  }

  function backToSlots() {
    if (locked) {
      return;
    }

    setStepDirection(-1);
    setShowDetails(false);
    setResult(null);
  }

  function updateDetails(field: BookingField, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));

    if (result?.status === "failed") {
      setResult(null);
    }
  }

  async function confirm(request: BookingRequest, startedAt = Date.now()) {
    if (sending.current) {
      return;
    }

    sending.current = true;
    submittedRequest.current = { booking: request, startedAt };
    setIsBooking(true);

    try {
      const next = await submitBooking(request, startedAt).catch(
        () => ({ status: "booking_pending" }) as const,
      );

      // Keep the saved reservation visible while invitation status is uncertain.
      if (booking && !("startsAt" in next)) {
        return;
      }

      // A guard denial during recovery cannot establish whether the preceding write succeeded.
      if (needsRetry && next.status === "blocked") {
        setResult({ status: "booking_pending", message: next.message });

        return;
      }

      if (next.status === "checkout") {
        window.location.assign(next.url);

        return;
      }

      setResult(next);

      if (next.status === "slot_taken" || next.status === "failed") {
        submittedRequest.current = null;
      }

      if (next.status === "slot_taken") {
        setSelected(null);
        setStepDirection(-1);
        setShowDetails(false);
        await refreshSlots();
      } else if ("startsAt" in next) {
        setStepDirection(1);
      }
    } finally {
      sending.current = false;
      setIsBooking(false);
    }
  }

  function retry() {
    if (submittedRequest.current) {
      void confirm(submittedRequest.current.booking, submittedRequest.current.startedAt);
    }
  }

  function submitDetails(values: BookingDetailsValues): BookingField | undefined {
    if (needsRetry) {
      retry();

      return;
    }

    if (!selected || sending.current || result?.status === "blocked") {
      return;
    }

    setDetails(values);
    const parsed = bookingDetailsSchema.safeParse(values);

    if (!parsed.success) {
      const fields = z.flattenError(parsed.error).fieldErrors;

      setErrors({ name: fields.name?.[0], email: fields.email?.[0], note: fields.note?.[0] });

      return (["name", "email", "note"] as const).find((field) => fields[field]?.length);
    }

    setErrors({});
    setResult(null);
    void confirm({ ...parsed.data, startsAt: selected, attemptId: crypto.randomUUID() });
  }

  return {
    availability,
    refreshSlots,
    selected,
    selectSlot,
    step,
    stepDirection,
    openDetails,
    backToSlots,
    details,
    errors,
    updateDetails,
    submitDetails,
    isBooking,
    locked,
    needsRetry,
    slotTaken,
    blocked: result?.status === "blocked",
    bookingError,
    booking,
    retry,
  };
}
