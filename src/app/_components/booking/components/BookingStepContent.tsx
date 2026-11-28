import { motion, useIsPresent, useReducedMotion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { BOOKING_MOTION } from "../booking-motion";

export function BookingStepContent({
  direction,
  children,
  onReady,
}: {
  direction: -1 | 1;
  children: ReactNode;
  onReady?: (element: HTMLDivElement) => void;
}) {
  const content = useRef<HTMLDivElement>(null);

  const isPresent = useIsPresent();

  const reduce = useReducedMotion();

  useEffect(() => {
    if (isPresent && content.current) {
      onReady?.(content.current);
    }
  }, [isPresent, onReady]);

  return (
    <motion.div
      ref={content}
      className="booking-step-content"
      data-direction={direction}
      tabIndex={-1}
      inert={!isPresent}
      aria-hidden={!isPresent || undefined}
      initial={reduce ? false : { opacity: 0, x: direction * 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, transition: { duration: reduce ? 0 : BOOKING_MOTION.exitDuration } }}
      transition={{
        duration: reduce ? 0 : BOOKING_MOTION.enterDuration,
        ease: BOOKING_MOTION.easeOut,
      }}
    >
      {children}
    </motion.div>
  );
}
