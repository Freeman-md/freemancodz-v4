import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useId, useRef } from "react";
import { Button } from "@/app/_components/ui/Button";
import { formatBookingTime } from "./booking-format";
import { BOOKING_MOTION } from "./booking-motion";
import { BookingConfirmation } from "./components/BookingConfirmation";
import { BookingDetails } from "./components/BookingDetails";
import { BookingProgress } from "./components/BookingProgress";
import { BookingStepContent } from "./components/BookingStepContent";
import { SelectedSlotSummary } from "./components/SelectedSlotSummary";
import { WeeklySlots } from "./components/WeeklySlots";
import type { BookingActions } from "./types";
import { useBookingFlow } from "./use-booking-flow";
import "./booking.css";

type BookingPanelProps = BookingActions & {
  title: string;
  meetingTitle: string;
  includeNote?: boolean;
};

export function BookingPanel({
  title,
  meetingTitle,
  includeNote = false,
  loadSlots,
  submitBooking,
}: BookingPanelProps) {
  const flow = useBookingFlow({ loadSlots, submitBooking });

  const id = useId();

  const formId = `${id}-details`;

  const reduce = useReducedMotion();

  const frame = useRef<HTMLDivElement>(null);

  const restoreSlotFocus = useRef(false);

  const { slotTaken } = flow;

  const schedule = flow.availability?.status === "available" ? flow.availability : null;

  const handleSlotsReady = useCallback(
    (content: HTMLDivElement) => {
      if (!restoreSlotFocus.current && !slotTaken) {
        return;
      }

      const target =
        content.querySelector<HTMLButtonElement>('.booking-slot[aria-pressed="true"]') ??
        content.querySelector<HTMLButtonElement>(".booking-slot") ??
        content;

      target.focus({ preventScroll: slotTaken });
      restoreSlotFocus.current = false;
    },
    [slotTaken],
  );

  function clearSelection() {
    frame.current?.querySelector<HTMLButtonElement>('.booking-slot[aria-pressed="true"]')?.focus();
    flow.selectSlot(null);
  }

  function backToSlots() {
    restoreSlotFocus.current = true;
    flow.backToSlots();
  }

  return (
    <motion.section
      className="booking-panel"
      aria-labelledby={`${id}-title`}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduce ? 0 : BOOKING_MOTION.travelDuration,
        ease: BOOKING_MOTION.easeOut,
      }}
    >
      <h2 className="booking-panel-title" id={`${id}-title`}>
        {title}
      </h2>
      <BookingProgress step={flow.step} onBack={backToSlots} locked={flow.locked} />
      <div ref={frame} className="booking-shell booking-step-shell">
        <AnimatePresence initial={false} mode="wait">
          <BookingStepContent
            key={flow.step}
            direction={flow.stepDirection}
            onReady={flow.step === "slots" ? handleSlotsReady : undefined}
          >
            {flow.step === "slots" && (
              <WeeklySlots
                availability={flow.availability}
                selected={flow.selected}
                onSelect={flow.selectSlot}
                onRetry={() => void flow.refreshSlots()}
                message={flow.bookingError}
              />
            )}
            {flow.step === "details" && schedule && (
              <BookingDetails
                formId={formId}
                includeNote={includeNote}
                values={flow.details}
                errors={flow.errors}
                onChange={flow.updateDetails}
                onSubmit={flow.submitDetails}
                durationMinutes={schedule.durationMinutes}
                locked={flow.locked}
                isBooking={flow.isBooking}
                bookingError={flow.bookingError}
              />
            )}
            {flow.booking && schedule && (
              <BookingConfirmation
                booking={flow.booking}
                name={flow.details.name}
                meetingTitle={meetingTitle}
                durationMinutes={schedule.durationMinutes}
                timeZone={schedule.timeZone}
                isBooking={flow.isBooking}
                onRetry={flow.retry}
              />
            )}
          </BookingStepContent>
        </AnimatePresence>
      </div>
      <AnimatePresence initial={false}>
        {flow.selected && schedule && flow.step !== "confirmation" && (
          <SelectedSlotSummary startsAt={flow.selected} timeZone={schedule.timeZone}>
            {flow.step === "slots" ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  className="booking-button booking-button-quiet"
                  onClick={clearSelection}
                >
                  Clear
                </Button>
                <Button
                  key="open-details"
                  type="button"
                  className="booking-button"
                  onClick={flow.openDetails}
                >
                  Book it
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  className="booking-button booking-button-quiet"
                  disabled={flow.locked}
                  onClick={backToSlots}
                >
                  Back
                </Button>
                <Button
                  key="confirm-booking"
                  type="submit"
                  className="booking-button"
                  form={formId}
                  disabled={flow.isBooking || flow.blocked}
                >
                  {flow.isBooking
                    ? "Confirming…"
                    : flow.needsRetry
                      ? "Retry booking"
                      : "Confirm booking"}
                </Button>
              </>
            )}
          </SelectedSlotSummary>
        )}
      </AnimatePresence>
      <p className="sr-only" role="status" aria-atomic="true">
        {flow.selected && schedule
          ? `Selected ${formatBookingTime(flow.selected, schedule.timeZone)}`
          : "Select an available time."}
      </p>
    </motion.section>
  );
}
