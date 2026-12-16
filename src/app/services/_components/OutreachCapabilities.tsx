import {
  motion,
  transform,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { BadgeCheck, FileText, Mail } from "lucide-react";
import { useRef, useState } from "react";
import { ProspectRecord } from "./ProspectIllustration";

const capabilities = [
  { kind: "qualification", icon: BadgeCheck, title: "Qualify" },
  { kind: "research", icon: FileText, title: "Research" },
  { kind: "message", icon: Mail, title: "Personalise" },
] as const;

type Capability = (typeof capabilities)[number];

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

export function ScrollCapabilities() {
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

export function StackedCapabilities() {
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
