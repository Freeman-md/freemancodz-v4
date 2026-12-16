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

export type Metric = MetricDefinition & { value: number | null };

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

export function getMetrics(inputs: OutreachImpactInputs): Metric[] {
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

export function formatReading(metric: Metric, progress = 1) {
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

export function readingDescription(metric: Metric) {
  if (metric.value === null) {
    return "Enter your numbers to see the estimate.";
  }

  const approximation = metric.key === "recorded" ? "" : "Approximately ";

  return `${approximation}${formatReading(metric)} ${metric.unit.replace(" / ", " per ")}.`;
}
