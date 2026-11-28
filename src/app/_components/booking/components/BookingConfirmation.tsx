import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/app/_components/ui/Button";
import { formatBookingDate, formatSlotTime } from "../booking-format";
import { BOOKING_MOTION } from "../booking-motion";
import type { BookingConfirmation as Confirmation } from "../types";

const CHARACTER_INTERVAL = 0.018;

const IMMEDIATE = { duration: 0, delay: 0 };

function flipAt(delay: number, y = 0): Variants {
  const settled = { opacity: 1, rotateX: 0, y: 0 };

  return {
    hidden: { opacity: 0, rotateX: -75, y },
    visible: {
      ...settled,
      transition: { delay, duration: BOOKING_MOTION.enterDuration, ease: BOOKING_MOTION.easeOut },
    },
    instant: { ...settled, transition: IMMEDIATE },
  };
}

function TypedText({ text, delay }: { text: string; delay: number }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {Array.from(text).map((character, index) => (
          <motion.span
            key={index}
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: { duration: 0, delay: delay + index * CHARACTER_INTERVAL },
              },
              instant: { opacity: 1, transition: IMMEDIATE },
            }}
          >
            {character}
          </motion.span>
        ))}
      </span>
    </>
  );
}

export function BookingConfirmation({
  booking,
  name,
  meetingTitle,
  durationMinutes,
  timeZone,
  isBooking,
  onRetry,
}: {
  booking: Confirmation;
  name: string;
  meetingTitle: string;
  durationMinutes: number;
  timeZone: string;
  isBooking: boolean;
  onRetry: () => void;
}) {
  const id = useId();

  const heading = useRef<HTMLHeadingElement>(null);

  const reduce = useReducedMotion();

  const [skipSequence, setSkipSequence] = useState(false);

  const pending = booking.status === "invitation_pending";

  const firstName = name.trim().split(/\s+/)[0];

  const date = formatBookingDate(booking.startsAt, timeZone);

  const duration = `${durationMinutes}-minute call`;

  // The typing duration determines when the next line enters.
  const headingAt = BOOKING_MOTION.enterDuration + 0.5;

  const messageAt = headingAt + BOOKING_MOTION.enterDuration;

  const meetingAt = messageAt + BOOKING_MOTION.enterDuration;

  const durationAt = meetingAt + BOOKING_MOTION.enterDuration;

  const dateAt = durationAt + duration.length * CHARACTER_INTERVAL;

  const timeAt = dateAt + date.length * CHARACTER_INTERVAL;

  const actionAt = timeAt + BOOKING_MOTION.enterDuration;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [pending]);

  return (
    <motion.div
      className="booking-confirmation"
      aria-labelledby={id}
      initial={reduce ? false : "hidden"}
      animate={reduce || skipSequence ? "instant" : "visible"}
    >
      <svg className="booking-success-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="currentColor" opacity="0.04" />
        <motion.circle
          cx="32"
          cy="32"
          r="28"
          stroke="currentColor"
          strokeWidth="1.5"
          variants={{
            hidden: { pathLength: 0 },
            visible: {
              pathLength: 1,
              transition: {
                delay: BOOKING_MOTION.enterDuration,
                duration: 0.35,
                ease: BOOKING_MOTION.easeOut,
              },
            },
            instant: { pathLength: 1, transition: IMMEDIATE },
          }}
        />
        <motion.path
          d="M20 32.5 28 40 44 24"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          variants={{
            hidden: { pathLength: 0 },
            visible: {
              pathLength: 1,
              transition: {
                delay: BOOKING_MOTION.enterDuration + 0.2,
                duration: BOOKING_MOTION.travelDuration,
                ease: BOOKING_MOTION.easeOut,
              },
            },
            instant: { pathLength: 1, transition: IMMEDIATE },
          }}
        />
      </svg>
      <motion.h3 id={id} ref={heading} tabIndex={-1} variants={flipAt(headingAt)}>
        {pending ? "Booked · invitation pending" : "Call confirmed"}
      </motion.h3>
      <motion.p className="booking-confirmation-message" variants={flipAt(messageAt, 6)}>
        Your time is reserved, {firstName}.
      </motion.p>
      <div className="booking-confirmation-meeting">
        <motion.h4 variants={flipAt(meetingAt)}>{meetingTitle}</motion.h4>
        <p>
          <TypedText text={duration} delay={durationAt} />
        </p>
        <p>
          <time dateTime={booking.startsAt}>
            <TypedText text={date} delay={dateAt} />
          </time>
        </p>
        <motion.p variants={flipAt(timeAt)}>
          {formatSlotTime(booking.startsAt, timeZone)} · {timeZone}
        </motion.p>
      </div>
      <motion.div className="booking-confirmation-action" variants={flipAt(actionAt)}>
        {pending ? (
          <Button
            type="button"
            className="booking-button"
            disabled={isBooking}
            onFocus={() => setSkipSequence(true)}
            onClick={onRetry}
          >
            {isBooking ? "Checking…" : "Retry invitation"}
          </Button>
        ) : (
          <p>Check your email for the calendar invitation and meeting link.</p>
        )}
      </motion.div>
    </motion.div>
  );
}
