import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { CalendarDays } from "lucide-react";
import type { ReactNode } from "react";
import { formatBookingDate, formatSlotTime } from "../booking-format";
import { BOOKING_MOTION } from "../booking-motion";

export function SelectedSlotSummary({
  startsAt,
  timeZone,
  children,
}: {
  startsAt: string;
  timeZone: string;
  children: ReactNode;
}) {
  const isPresent = useIsPresent();

  const reduce = useReducedMotion();

  const date = formatBookingDate(startsAt, timeZone);

  const time = formatSlotTime(startsAt, timeZone);

  return (
    <motion.div
      className="booking-summary-motion"
      inert={!isPresent}
      aria-hidden={!isPresent || undefined}
      initial={reduce ? false : { height: 0, opacity: 0, y: -10 }}
      animate={{ height: "auto", opacity: 1, y: 0 }}
      exit={{ height: 0, opacity: 0, y: reduce ? 0 : -10 }}
      transition={{
        duration: reduce ? 0 : BOOKING_MOTION.travelDuration,
        ease: BOOKING_MOTION.easeOut,
      }}
    >
      <section className="booking-summary" aria-label="Selected slot summary">
        <div className="booking-summary-details">
          <span className="booking-summary-icon" aria-hidden="true">
            <CalendarDays size={16} />
          </span>
          <div className="booking-summary-text">
            <time className="booking-summary-day" dateTime={startsAt}>
              <span className="sr-only">{date}</span>
              <span className="booking-summary-date" aria-hidden="true">
                {reduce ? (
                  date
                ) : (
                  <AnimatePresence initial={false} mode="wait">
                    <motion.span
                      key={date}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: BOOKING_MOTION.exitDuration } }}
                      transition={{
                        duration: BOOKING_MOTION.enterDuration,
                        ease: BOOKING_MOTION.easeOut,
                      }}
                    >
                      {date}
                    </motion.span>
                  </AnimatePresence>
                )}
              </span>
            </time>
            <p>
              <span className="sr-only">{time}</span>
              <span className="booking-summary-time" aria-hidden="true">
                {reduce ? (
                  time
                ) : (
                  <AnimatePresence initial={false} mode="wait">
                    <motion.span
                      className="booking-summary-time-value"
                      key={time}
                      initial={{ opacity: 0, transform: "rotateX(-75deg)" }}
                      animate={{ opacity: 1, transform: "rotateX(0deg)" }}
                      exit={{
                        opacity: 0,
                        transform: "rotateX(75deg)",
                        transition: { duration: BOOKING_MOTION.exitDuration },
                      }}
                      transition={{
                        duration: BOOKING_MOTION.enterDuration,
                        ease: BOOKING_MOTION.easeOut,
                      }}
                    >
                      {time}
                    </motion.span>
                  </AnimatePresence>
                )}
              </span>{" "}
              <span className="booking-summary-timezone">· {timeZone}</span>
            </p>
          </div>
        </div>
        <div className="booking-summary-actions">{children}</div>
      </section>
    </motion.div>
  );
}
