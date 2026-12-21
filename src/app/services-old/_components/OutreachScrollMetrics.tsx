import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionStyle,
} from "framer-motion";
import { useRef, useState } from "react";
import { formatReading, getMetrics, readingDescription, type Metric } from "./outreach-metrics";
import { OutreachImpactFields, type OutreachImpactEditor } from "./OutreachImpactFields";
import { MetricCopy, MetricDial } from "./OutreachMetric";
import { during } from "./outreach-scroll";

// Each scene has its own travel in viewport heights, including its approach.
const metricLength = 1.04;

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

export function ScrollMetrics({ inputs, onInputChange }: OutreachImpactEditor) {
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
