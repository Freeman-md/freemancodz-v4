import type { Transition, Variants } from "framer-motion";

export const buttonSpring = { type: "spring", stiffness: 260, damping: 22 } satisfies Transition;
export const cardSpring = { type: "spring", stiffness: 220, damping: 24 } satisfies Transition;
export const pillSpring = { type: "spring", stiffness: 300, damping: 22 } satisfies Transition;
export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 220, damping: 26 } },
} satisfies Variants;
export const entrance = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
} satisfies Variants;
export const wordStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } },
} satisfies Variants;
export const wordReveal = {
  hidden: { opacity: 0, y: 12, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { type: "spring", stiffness: 220, damping: 26 },
  },
} satisfies Variants;
export const cardReveal = {
  hidden: { opacity: 0, y: 24, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 180, damping: 24 },
  },
} satisfies Variants;
