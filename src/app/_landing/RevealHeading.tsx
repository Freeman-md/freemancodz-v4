import { motion } from "framer-motion";
import { wordReveal, wordStagger } from "./motion";
import { useLandingReducedMotion } from "./useLandingReducedMotion";

export function RevealHeading({
  id,
  text,
  className,
}: {
  id: string;
  text: string;
  className?: string;
}) {
  const reduced = useLandingReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      className={className}
    >
      <motion.h2
        id={id}
        variants={wordStagger}
        className="text-display-l md:text-display-xl text-ink"
      >
        <span>
          {text.split(/(\s+)/).map((token, index) =>
            /^\s+$/.test(token) ? (
              token
            ) : (
              <motion.span
                data-landing-reveal
                key={index}
                variants={wordReveal}
                className="inline-block"
              >
                {token}
              </motion.span>
            ),
          )}
        </span>
      </motion.h2>
    </motion.div>
  );
}
