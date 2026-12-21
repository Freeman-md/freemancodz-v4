import { motion, type MotionStyle, type MotionValue } from "framer-motion";
import { readingDescription, type Metric } from "./outreach-metrics";

export function MetricCopy({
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

export function MetricDial({ style }: { style: MotionStyle }) {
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
