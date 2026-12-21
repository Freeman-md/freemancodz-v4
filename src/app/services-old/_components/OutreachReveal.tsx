import type { MotionStyle } from "framer-motion";
import { formatReading, getMetrics } from "./outreach-metrics";
import { OutreachImpactFields, type OutreachImpactEditor } from "./OutreachImpactFields";
import { MetricCopy, MetricDial } from "./OutreachMetric";
import { ScrollIntroduction, StackedIntroduction } from "./OutreachIntroduction";
import { ScrollMetrics } from "./OutreachScrollMetrics";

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
      <StackedIntroduction interactive={interactive} />
    </div>
  );
}
