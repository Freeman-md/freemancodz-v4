import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { BOOKING_MOTION } from "../booking-motion";

function ErrorMessage({ message, id }: { message: string; id?: string }) {
  const isPresent = useIsPresent();

  const reduce = useReducedMotion();

  return (
    <motion.div
      className="booking-error-motion"
      aria-hidden={!isPresent || undefined}
      initial={reduce ? false : { height: 0, opacity: 0, y: -4 }}
      animate={{ height: "auto", opacity: 1, y: 0 }}
      exit={{ height: 0, opacity: 0, y: reduce ? 0 : -4 }}
      transition={{
        duration: reduce
          ? 0
          : isPresent
            ? BOOKING_MOTION.enterDuration
            : BOOKING_MOTION.exitDuration,
        ease: BOOKING_MOTION.easeOut,
      }}
    >
      <p className="booking-field-error" id={id} role="alert">
        {message}
      </p>
    </motion.div>
  );
}

export function BookingFieldError({ message, id }: { message?: string | null; id?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && <ErrorMessage message={message} id={id} />}
    </AnimatePresence>
  );
}
