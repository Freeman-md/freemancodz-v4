import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "framer-motion";
import { useRef, useState } from "react";
import { OutreachImpactFields, type OutreachImpactEditor } from "./OutreachImpactFields";
import { OutreachWalkthrough } from "./OutreachWalkthrough";
import {
  calculateOutreachImpact,
  type OutreachImpactInput,
  type OutreachImpactInputs,
} from "./outreach-impact";

const outreachSnapshot = { recorded: 542, ready: 67 };

const readyShare = outreachSnapshot.ready / outreachSnapshot.recorded;

type MetricDefinition = {
  key: "recorded" | keyof ReturnType<typeof calculateOutreachImpact>;
  label: string;
  increaseLabel?: string;
  digits: 0 | 1 | 2;
  unit: string;
  context?: string;
  fields: readonly OutreachImpactInput[];
  prefix?: string;
  sweep: number;
  trace: number;
  rings: number;
};

const metricDefinitions: readonly MetricDefinition[] = [
  {
    key: "recorded",
    label: "Start with a shortlist",
    digits: 1,
    unit: "% progression",
    context: `${outreachSnapshot.ready} of ${outreachSnapshot.recorded} prospects ready to contact.`,
    fields: [],
    sweep: readyShare * 360,
    trace: 0,
    rings: 0,
  },
  {
    key: "weeklyHours",
    label: "Get your hours back",
    increaseLabel: "Extra time each week",
    digits: 2,
    unit: "hours / week",
    fields: ["weeklyProspects", "manualMinutes", "assistedMinutes"],
    sweep: 360,
    trace: 0.7,
    rings: 0,
  },
  {
    key: "annualValue",
    label: "Save some money",
    increaseLabel: "Cost of the extra time",
    digits: 0,
    prefix: "£",
    unit: "per year",
    context: "Try your own hourly rate.",
    fields: ["hourlyRate", "workingWeeks"],
    sweep: 320,
    trace: 1,
    rings: 1,
  },
];

type Metric = MetricDefinition & { value: number | null };

const numberFormats = [0, 1, 2].map(
  (digits) =>
    new Intl.NumberFormat("en-GB", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
);

const compactNumber = new Intl.NumberFormat("en-GB", {
  notation: "compact",
  maximumFractionDigits: 2,
});

const systemTitle = (
  <>
    <span className="outreach-system-title-prefix">The</span> Intelligent Outreach System
  </>
);

// Each scene has its own travel in viewport heights, including its approach.
const metricLength = 1.04;

const introducingStart = 0.7;

const titleStart = introducingStart + 1.82;

const titleRevealLength = 0.37;

const introductionLength = titleStart + titleRevealLength + 0.12;

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function during(progress: number, start: number, end: number) {
  const phase = clamp((progress - start) / (end - start));

  return phase * phase * (3 - 2 * phase);
}

function getMetrics(inputs: OutreachImpactInputs): Metric[] {
  const projection = calculateOutreachImpact(inputs);

  return metricDefinitions.map((definition) => {
    const result = definition.key === "recorded" ? readyShare * 100 : projection[definition.key];

    const value = result === null ? null : Math.abs(result);

    return {
      ...definition,
      value,
      label:
        result !== null && result < 0
          ? (definition.increaseLabel ?? definition.label)
          : definition.label,
    };
  });
}

function formatReading(metric: Metric, progress = 1) {
  if (metric.value === null) {
    return "—";
  }

  const reading = metric.value * progress;

  if (reading >= 1_000_000) {
    return `${metric.prefix ?? ""}${compactNumber.format(reading)}`;
  }

  const decimals = 10 ** metric.digits;

  const value = progress === 1 ? reading : Math.floor(reading * decimals) / decimals;

  return `${metric.prefix ?? ""}${numberFormats[metric.digits].format(value)}`;
}

function readingDescription(metric: Metric) {
  if (metric.value === null) {
    return "Enter your numbers to see the estimate.";
  }

  const approximation = metric.key === "recorded" ? "" : "Approximately ";

  return `${approximation}${formatReading(metric)} ${metric.unit.replace(" / ", " per ")}.`;
}

function metricFrame(
  progress: number,
  approach: number,
  metrics: readonly Metric[],
  settledIndex: number | null,
) {
  const index = Math.min(metrics.length - 1, Math.floor(progress));

  const local = progress - index;

  const metric = metrics[index];

  const first = index === 0;

  const last = index === metrics.length - 1;

  const count =
    settledIndex === index ? 1 : during(local + (first ? 0.22 * approach : 0), 0.07, 0.61);

  const enter = first ? 1 : during(local, 0.02, 0.18);

  const leave = last ? 1 : 1 - during(local, 0.84, 0.99);

  return {
    metric,
    index,
    count,
    arc: metric.value === null ? 0 : count * enter * leave,
    fieldsVisibility: local >= 0.16 && (last || local <= 0.96) ? "visible" : "hidden",
    copyOpacity: enter * leave,
    copyY: 15 * (1 - enter) - 17 * (1 - leave),
  } as const;
}

function MetricCopy({
  metric,
  reading,
  animated,
}: {
  metric: Metric;
  reading: MotionValue<string> | string;
  animated?: boolean;
}) {
  return (
    <div aria-hidden={animated || undefined}>
      <h3 className="outreach-metric-label">{metric.label}</h3>
      <p className="outreach-metric-reading" data-metric={metric.key} aria-hidden="true">
        <span className="outreach-metric-number">
          {metric.key !== "recorded" && metric.value !== null && (
            <span className="outreach-metric-approximation">≈</span>
          )}
          <motion.span className="outreach-metric-count">{reading}</motion.span>
        </span>
        <span className="outreach-metric-unit">{metric.unit}</span>
      </p>
      {!animated && (
        <p className="sr-only" role={metric.key === "recorded" ? undefined : "status"}>
          {readingDescription(metric)}
        </p>
      )}
      {metric.context && <p className="outreach-metric-context">{metric.context}</p>}
      {metric.value === null && (
        <p className="outreach-impact-hint">{readingDescription(metric)}</p>
      )}
    </div>
  );
}

function MetricDial({ style }: { style: MotionStyle }) {
  return (
    <motion.div className="outreach-metric-dial" style={style} aria-hidden="true">
      <div className="outreach-dial-ticks" />
      <div className="outreach-dial-guide outreach-dial-guide-outer" />
      <div className="outreach-dial-guide outreach-dial-guide-middle" />
      <div className="outreach-dial-guide outreach-dial-guide-inner" />
      <div className="outreach-dial-path" />
      <div className="outreach-dial-trace" />
      <div className="outreach-dial-sweep" />
      <div className="outreach-dial-tip" />
      <div className="outreach-dial-wave" />
      <div className="outreach-dial-wave outreach-dial-wave-inner" />
      <div className="outreach-dial-centre" />
    </motion.div>
  );
}

function ScrollMetrics({ inputs, onInputChange }: OutreachImpactEditor) {
  const section = useRef<HTMLElement>(null);

  const { scrollYProgress: approach } = useScroll({
    target: section,
    offset: ["start end", "start start"],
  });

  const { scrollYProgress: pinnedProgress } = useScroll({
    target: section,
    offset: ["start start", "end end"],
  });

  const metrics = getMetrics(inputs);

  const [settledIndex, setSettledIndex] = useState<number | null>(null);

  const frame = useTransform(() =>
    metricFrame(pinnedProgress.get() * metrics.length, approach.get(), metrics, settledIndex),
  );

  const index = useTransform(frame, (value) => value.index);

  const [activeIndex, setActiveIndex] = useState(() => index.get());

  const activeMetric = metrics[activeIndex];

  const opacity = useTransform(approach, (value) => during(value, 0.14, 0.84));

  const fieldsVisibility = useTransform(frame, (value) => value.fieldsVisibility);

  const reading = useTransform(frame, (value) => formatReading(value.metric, value.count));

  const copyOpacity = useTransform(frame, (value) => value.copyOpacity);

  const copyY = useTransform(frame, (value) => value.copyY);

  const sweep = useTransform(frame, (value) => `${value.metric.sweep * value.arc}deg`);

  const trace = useTransform(frame, (value) => `${30 + value.metric.trace * 286 * value.arc}deg`);

  const tip = useTransform(frame, (value) => value.arc);

  const rings = useTransform(frame, (value) => value.metric.rings * value.arc);

  useMotionValueEvent(index, "change", (next) => {
    setActiveIndex(next);
    setSettledIndex(null);
  });

  return (
    <section
      className="outreach-metrics-scroll site-full-bleed"
      aria-label="Outreach results"
      ref={section}
      style={{ minBlockSize: `${Math.round((1 + metricLength * metrics.length) * 100)}svh` }}
    >
      <dl className="sr-only">
        {metrics.map((metric) => (
          <div key={metric.key}>
            <dt>{metric.label}</dt>
            <dd>
              {readingDescription(metric)} {metric.context}
            </dd>
          </div>
        ))}
      </dl>
      <div className="outreach-metrics-sticky">
        <motion.div className="outreach-metrics" style={{ opacity }}>
          <motion.div className="outreach-metric-copy" style={{ opacity: copyOpacity, y: copyY }}>
            <MetricCopy metric={activeMetric} reading={reading} animated />
            {activeMetric.fields.length > 0 && (
              <motion.div style={{ visibility: fieldsVisibility }}>
                <OutreachImpactFields
                  activeFields={activeMetric.fields}
                  inputs={inputs}
                  onInputChange={onInputChange}
                  onFocus={() => setSettledIndex(activeIndex)}
                />
                {settledIndex === activeIndex && (
                  <p className="sr-only" role="status">
                    {activeMetric.label}. {readingDescription(activeMetric)}
                  </p>
                )}
              </motion.div>
            )}
          </motion.div>
          <MetricDial
            style={
              {
                "--outreach-dial-sweep": sweep,
                "--outreach-dial-trace": trace,
                "--outreach-dial-tip": tip,
                "--outreach-dial-rings": rings,
              } as MotionStyle
            }
          />
        </motion.div>
      </div>
    </section>
  );
}

function ScrollIntroduction() {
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

export function ScrollOutreachReveal(editor: OutreachImpactEditor) {
  return (
    <>
      <ScrollMetrics {...editor} />
      <ScrollIntroduction />
    </>
  );
}

export function StackedOutreachReveal({
  inputs,
  onInputChange,
  interactive,
}: OutreachImpactEditor & { interactive: boolean }) {
  const metrics = getMetrics(inputs);

  return (
    <div className="outreach-reveal-stacked site-full-bleed">
      <section aria-label="Outreach evidence">
        {metrics.map((metric) => (
          <div className="outreach-metrics" key={metric.key}>
            <div className="outreach-metric-copy">
              <MetricCopy metric={metric} reading={formatReading(metric)} />
              {interactive && metric.fields.length > 0 && (
                <OutreachImpactFields
                  activeFields={metric.fields}
                  inputs={inputs}
                  onInputChange={onInputChange}
                />
              )}
            </div>
            <MetricDial
              style={
                {
                  "--outreach-dial-sweep": `${metric.sweep}deg`,
                  "--outreach-dial-trace": `${30 + metric.trace * 286}deg`,
                  "--outreach-dial-tip": 1,
                  "--outreach-dial-rings": metric.rings,
                } as MotionStyle
              }
            />
          </div>
        ))}
      </section>
      <section aria-labelledby="outreach-system-title">
        <div className="outreach-system-stacked">
          <p aria-hidden="true">INTRODUCING</p>
          <h2 className="outreach-system-title" id="outreach-system-title">
            {systemTitle}
          </h2>
        </div>
        <OutreachWalkthrough mode={interactive ? "manual" : "static"} />
      </section>
    </div>
  );
}
