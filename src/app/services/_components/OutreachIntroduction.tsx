import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { during, clamp } from "./outreach-scroll";
import { OutreachWalkthrough } from "./OutreachWalkthrough";

const systemTitle = (
  <>
    <span className="outreach-system-title-prefix">The</span> Intelligent Outreach System
  </>
);

// Scene travel in viewport heights, including its approach.
const introducingStart = 0.7;

const titleStart = introducingStart + 1.82;

const titleRevealLength = 0.37;

const introductionLength = titleStart + titleRevealLength + 0.12;

export function ScrollIntroduction() {
  const introduction = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({ target: introduction, offset: ["start end", "end end"] });

  const { scrollYProgress: exitProgress } = useScroll({
    target: introduction,
    offset: ["end end", "end 70%"],
  });

  const progress = useTransform(scrollYProgress, (value) => value * introductionLength);

  const introducingVisibility = useTransform(progress, (value) =>
    value >= introducingStart && value < titleStart ? "visible" : "hidden",
  );

  const introducingX = useTransform(progress, (value) => {
    const travel = clamp((value - introducingStart) / (titleStart - introducingStart));

    return `calc(${102 - 105 * travel}vw - ${100 * travel}%)`;
  });

  const titleOpacity = useTransform(progress, (value) =>
    during(value, titleStart, titleStart + titleRevealLength),
  );

  const titleScale = useTransform(
    () => (0.92 + 0.08 * titleOpacity.get()) * (1 - 0.24 * during(exitProgress.get(), 0, 1)),
  );

  return (
    <section
      className="outreach-system-scroll site-full-bleed"
      aria-labelledby="outreach-system-title"
    >
      <div
        className="outreach-introduction-scroll"
        ref={introduction}
        style={{ minBlockSize: `${Math.round(introductionLength * 100)}svh` }}
      >
        <div className="outreach-introduction-sticky">
          <motion.p
            className="outreach-introducing"
            style={{ visibility: introducingVisibility, x: introducingX }}
            aria-hidden="true"
          >
            INTRODUCING
          </motion.p>
          <motion.h2
            className="outreach-system-title"
            id="outreach-system-title"
            style={{ opacity: titleOpacity, scale: titleScale }}
          >
            {systemTitle}
          </motion.h2>
        </div>
      </div>
      <OutreachWalkthrough mode="autoplay" />
    </section>
  );
}

export function StackedIntroduction({ interactive }: { interactive: boolean }) {
  return (
    <section aria-labelledby="outreach-system-title">
      <div className="outreach-system-stacked">
        <p aria-hidden="true">INTRODUCING</p>
        <h2 className="outreach-system-title" id="outreach-system-title">
          {systemTitle}
        </h2>
      </div>
      <OutreachWalkthrough mode={interactive ? "manual" : "static"} />
    </section>
  );
}
