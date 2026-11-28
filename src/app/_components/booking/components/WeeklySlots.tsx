import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { useId } from "react";
import { Button } from "@/app/_components/ui/Button";
import type { AvailableBookingSlots } from "@/contracts/booking.contract";
import { formatBookingDate, formatBookingTime, formatSlotTime } from "../booking-format";
import { BOOKING_MOTION } from "../booking-motion";
import type { BookingAvailability } from "../types";
import { BookingFieldError } from "./BookingFieldError";

const weekdayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" });

const rangeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});

export function WeeklySlots({
  availability,
  selected,
  onSelect,
  onRetry,
  message,
}: {
  availability: BookingAvailability | null;
  selected: string | null;
  onSelect: (startsAt: string) => void;
  onRetry: () => void;
  message: string | null;
}) {
  let content;

  if (!availability) {
    content = <p role="status">Checking available times…</p>;
  } else if (availability.status === "blocked") {
    content = <p role="alert">{availability.message}</p>;
  } else if (availability.status === "unavailable") {
    content = (
      <>
        <p role="status">Available times couldn’t be loaded.</p>
        <Button type="button" className="booking-button" onClick={onRetry}>
          Try again
        </Button>
      </>
    );
  } else if (availability.days.some((day) => day.starts.length)) {
    return (
      <>
        {message && (
          <div className="booking-slot-alert">
            <BookingFieldError message={message} />
          </div>
        )}
        <WeekGrid
          days={availability.days}
          timeZone={availability.timeZone}
          selected={selected}
          onSelect={onSelect}
        />
      </>
    );
  } else {
    content = <p role="status">No times are available in the next seven days.</p>;
  }

  return (
    <div className="booking-availability-state">
      <BookingFieldError message={message} />
      {content}
    </div>
  );
}

function WeekGrid({
  days,
  timeZone,
  selected,
  onSelect,
}: {
  days: AvailableBookingSlots["days"];
  timeZone: string;
  selected: string | null;
  onSelect: (startsAt: string) => void;
}) {
  const hintId = useId();

  const reduce = useReducedMotion();

  const first = days.at(0);

  const last = days.at(-1);

  return (
    <>
      <header className="booking-header">
        {first && last && (
          <p className="booking-week-range">
            {rangeFormat.formatRange(new Date(first.date), new Date(last.date))}
          </p>
        )}
        <span className="booking-timezone" aria-label={`Timezone: ${timeZone}`}>
          {timeZone}
        </span>
      </header>
      <p className="booking-scroll-hint" id={hintId}>
        Scroll horizontally to see all seven days.
      </p>
      <div
        className="booking-slots-scroll"
        role="region"
        aria-label="Weekly available times"
        aria-describedby={hintId}
        tabIndex={0}
      >
        <motion.div
          className="booking-slots-grid"
          initial={reduce ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{
            duration: reduce ? 0 : BOOKING_MOTION.enterDuration,
            ease: BOOKING_MOTION.easeOut,
          }}
        >
          {days.map((day) => {
            const date = new Date(day.date);

            return (
              <section
                key={day.date}
                className="booking-day"
                aria-label={formatBookingDate(day.date)}
              >
                <h3 className="booking-day-heading">
                  <time dateTime={day.date}>
                    {weekdayFormat.format(date)} <span>{date.getUTCDate()}</span>
                  </time>
                </h3>
                <div className="booking-day-slots">
                  {day.starts.length === 0 ? (
                    <p className="booking-no-slots">No availability</p>
                  ) : (
                    day.starts.map((startsAt) => (
                      <Button
                        key={startsAt}
                        type="button"
                        variant="outline"
                        className="booking-slot"
                        aria-pressed={selected === startsAt}
                        aria-label={formatBookingTime(startsAt, timeZone)}
                        data-booking-slot={startsAt}
                        onClick={() => onSelect(startsAt)}
                      >
                        {selected === startsAt && <Check className="size-3" aria-hidden="true" />}
                        <span>{formatSlotTime(startsAt, timeZone)}</span>
                      </Button>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </motion.div>
      </div>
    </>
  );
}
