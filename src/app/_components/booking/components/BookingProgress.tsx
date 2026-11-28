import { motion, useReducedMotion } from "framer-motion";
import { BOOKING_MOTION } from "../booking-motion";
import type { BookingStep } from "../types";

const STEPS = ["Choose a slot", "Your details", "Confirmed"];

const STEP_INDEX = { slots: 0, details: 1, confirmation: 2 };

export function BookingProgress({
  step,
  onBack,
  locked,
}: {
  step: BookingStep;
  onBack: () => void;
  locked: boolean;
}) {
  const reduce = useReducedMotion();

  const activeIndex = STEP_INDEX[step];

  return (
    <nav className="booking-progress" aria-label="Booking progress">
      <ol>
        {STEPS.map((label, index) => (
          <li key={label} aria-current={index === activeIndex ? "step" : undefined}>
            <span className="booking-progress-line" aria-hidden="true">
              <motion.span
                className="booking-progress-fill"
                initial={false}
                animate={{ scaleX: index <= activeIndex ? 1 : 0 }}
                transition={{
                  duration: reduce ? 0 : BOOKING_MOTION.travelDuration,
                  ease: BOOKING_MOTION.easeOut,
                }}
              />
            </span>
            {index === 0 && step === "details" ? (
              <button type="button" onClick={onBack} disabled={locked}>
                {index + 1}. {label}
              </button>
            ) : (
              <span>
                {index + 1}. {label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
