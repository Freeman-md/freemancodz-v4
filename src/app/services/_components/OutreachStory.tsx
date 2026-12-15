"use client";

import {
  easeInOut,
  easeOut,
  motion,
  transform,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { BadgeCheck, FileText, Mail } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { outreachImpactDefaults, type OutreachImpactInput } from "./outreach-impact";
import { ScrollOutreachReveal, StackedOutreachReveal } from "./OutreachReveal";
import {
  fragmentKinds,
  ProspectFragment,
  ProspectRecord,
  type FragmentKind,
} from "./ProspectIllustration";

const sceneQuery = "(prefers-reduced-motion: no-preference)";

function subscribeToScenePreference(onChange: () => void) {
  const media = window.matchMedia(sceneQuery);

  media.addEventListener("change", onChange);

  return () => media.removeEventListener("change", onChange);
}

function useSceneMode() {
  return useSyncExternalStore<"scroll" | "stacked" | "server">(
    subscribeToScenePreference,
    () => (window.matchMedia(sceneQuery).matches ? "scroll" : "stacked"),
    () => "server",
  );
}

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

const capabilities = [
  { kind: "qualification", icon: BadgeCheck, title: "Qualify" },
  { kind: "research", icon: FileText, title: "Research" },
  { kind: "message", icon: Mail, title: "Personalise" },
] as const;

type Capability = (typeof capabilities)[number];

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

function ScrollConvergence() {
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

function StackedConvergence() {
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

function CapabilityTitle({ capability: { icon: Icon, title } }: { capability: Capability }) {
  return (
    <h3>
      <Icon size={25} aria-hidden="true" /> {title}
    </h3>
  );
}

function CapabilityWord({
  capability,
  index,
  active,
  progress,
}: {
  capability: Capability;
  index: number;
  active: boolean;
  progress: MotionValue<number>;
}) {
  const start = 0.07 + 0.21 * index;

  const y = useTransform(progress, transform([start, start + 0.25], [105, 0]));

  const opacity = useTransform(progress, transform([start, start + 0.24], [0, 1]));

  return (
    <motion.li data-active={active || undefined} style={{ y, opacity }}>
      <CapabilityTitle capability={capability} />
    </motion.li>
  );
}

function ScrollCapabilities() {
  const section = useRef<HTMLElement>(null);

  const [activeStep, setActiveStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start 87%", "end end"],
  });

  const step = useTransform(scrollYProgress, (progress) =>
    progress < 0.46 ? 0 : progress < 0.68 ? 1 : 2,
  );

  const recordOpacity = useTransform(scrollYProgress, transform([0.27, 0.49], [0, 1]));

  useMotionValueEvent(step, "change", setActiveStep);

  return (
    <section
      className="outreach-capabilities outreach-capabilities-scroll site-full-bleed"
      aria-labelledby="outreach-capabilities-title"
      ref={section}
    >
      <h2 className="sr-only" id="outreach-capabilities-title">
        What goes into the message
      </h2>
      <div className="outreach-capabilities-body site-content">
        <ol className="outreach-capability-steps" role="list">
          {capabilities.map((capability, index) => (
            <CapabilityWord
              key={capability.kind}
              capability={capability}
              index={index}
              active={activeStep === index}
              progress={scrollYProgress}
            />
          ))}
        </ol>
        <motion.div
          className="outreach-capability-record"
          style={{ opacity: recordOpacity }}
          aria-hidden="true"
        >
          <ProspectRecord focus={capabilities[activeStep].kind} />
        </motion.div>
      </div>
    </section>
  );
}

function StackedCapabilities() {
  return (
    <section
      className="outreach-capabilities outreach-capabilities-stacked site-full-bleed"
      aria-labelledby="outreach-capabilities-title"
    >
      <h2 className="sr-only" id="outreach-capabilities-title">
        What goes into the message
      </h2>
      <div className="outreach-capabilities-body site-content">
        <ol className="outreach-capability-steps" role="list">
          {capabilities.map((capability) => (
            <li key={capability.kind}>
              <CapabilityTitle capability={capability} />
            </li>
          ))}
        </ol>
        <div className="outreach-capability-record">
          <ProspectRecord />
        </div>
      </div>
    </section>
  );
}

export function OutreachStory() {
  const sceneMode = useSceneMode();

  const correctedLandingPosition = useRef(false);

  const [inputs, setInputs] = useState(outreachImpactDefaults);

  useEffect(() => {
    if (sceneMode === "server" || correctedLandingPosition.current) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      correctedLandingPosition.current = true;

      // The scroll scenes expand after hydration and move the offer sections below their initial anchors.
      const id = window.location.hash.slice(1);

      if (sceneMode === "scroll" && (id === "workflow-assessment" || id === "outreach-toolkit")) {
        document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [sceneMode]);

  function onInputChange(input: OutreachImpactInput, value: string) {
    setInputs((previous) => ({ ...previous, [input]: value }));
  }

  const impactEditor = { inputs, onInputChange };

  return sceneMode === "scroll" ? (
    <>
      <ScrollConvergence />
      <ScrollCapabilities />
      <ScrollOutreachReveal {...impactEditor} />
    </>
  ) : (
    <>
      <StackedConvergence />
      <StackedCapabilities />
      <StackedOutreachReveal {...impactEditor} interactive={sceneMode === "stacked"} />
    </>
  );
}
