import {
  easeInOut,
  easeOut,
  motion,
  transform,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useRef } from "react";
import { ProspectFragment } from "./ProspectIllustration";
import { fragmentKinds, type FragmentKind } from "./outreach-example";

const arrivals = {
  discovery: {
    side: -1,
    fromY: -65,
    around: [-326, -25],
    stack: [-64, -16, -13],
    angle: -9,
    start: 0.18,
  },
  qualification: {
    side: -1,
    fromY: -355,
    around: [-180, -146],
    stack: [-30, -59, -7],
    angle: -6,
    start: 0.22,
  },
  research: {
    side: 1,
    fromY: -253,
    around: [305, -107],
    stack: [41, -44, 9],
    angle: 8,
    start: 0.26,
  },
  contact: { side: 1, fromY: 295, around: [263, 115], stack: [58, 26, 13], angle: 6, start: 0.31 },
  message: {
    side: -1,
    fromY: 368,
    around: [-198, 142],
    stack: [0, 14, -2],
    angle: -5,
    start: 0.35,
  },
} satisfies Record<
  FragmentKind,
  {
    side: -1 | 1;
    fromY: number;
    around: [number, number];
    stack: [number, number, number];
    angle: number;
    start: number;
  }
>;

const titleScale = transform([0, 0.16, 0.7, 0.9], [1, 1, 0.57, 0.23]);

const cardGlide = { ease: [easeOut, easeInOut] };

function ConvergenceHeading() {
  return (
    <h2 id="streamline-outreach-title">
      <span>Streamline</span> <span>your outreach</span>
    </h2>
  );
}

function IncomingFragment({
  kind,
  progress,
}: {
  kind: FragmentKind;
  progress: MotionValue<number>;
}) {
  const { side, fromY, around, stack, angle, start } = arrivals[kind];

  const settle = [start, 0.63, 0.93];

  const viewportOffset = transform(settle, [side * 51, 0, 0], cardGlide);

  const cardOffset = transform(settle, [side * 160, around[0], stack[0]], cardGlide);

  const verticalOffset = transform(settle, [fromY, around[1], stack[1]], cardGlide);

  // Start beyond the viewport edge and retain the finished stack during the exit.
  const x = useTransform(
    progress,
    (value) => `calc(${viewportOffset(value)}vw + ${cardOffset(value)} * var(--outreach-travel-x))`,
  );

  const y = useTransform(
    progress,
    (value) => `calc(${verticalOffset(value)} * var(--outreach-travel-y))`,
  );

  const rotate = useTransform(
    progress,
    transform(settle, [angle * 1.5, angle, stack[2]], cardGlide),
  );

  const scale = useTransform(
    progress,
    transform(settle, [0.92, 1, kind === "message" ? 1.05 : 0.94]),
  );

  const opacity = useTransform(progress, transform([start, start + 0.16], [0, 1]));

  return (
    <motion.li className="outreach-incoming" style={{ x, y, rotate, scale, opacity }}>
      <ProspectFragment kind={kind} />
    </motion.li>
  );
}

export function ScrollConvergence() {
  const section = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });

  const headingScale = useTransform(scrollYProgress, titleScale);

  return (
    <section
      id="streamline-outreach"
      className="outreach-convergence outreach-convergence-scroll site-full-bleed"
      aria-labelledby="streamline-outreach-title"
      ref={section}
      tabIndex={-1}
    >
      <div className="outreach-convergence-sticky">
        <motion.header
          className="outreach-convergence-heading site-content"
          style={{ scale: headingScale }}
        >
          <ConvergenceHeading />
        </motion.header>

        <div className="outreach-convergence-field">
          <ol role="list">
            {fragmentKinds.map((kind) => (
              <IncomingFragment key={kind} kind={kind} progress={scrollYProgress} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function StackedConvergence() {
  return (
    <section
      id="streamline-outreach"
      className="outreach-convergence outreach-convergence-stacked site-full-bleed"
      aria-labelledby="streamline-outreach-title"
      tabIndex={-1}
    >
      <header className="outreach-convergence-heading site-content">
        <ConvergenceHeading />
      </header>
      <ol className="outreach-fragments-stacked site-content" role="list">
        {fragmentKinds.map((kind) => (
          <li key={kind}>
            <ProspectFragment kind={kind} />
          </li>
        ))}
      </ol>
    </section>
  );
}
