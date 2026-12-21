export const outreachImpactDefaults = {
  weeklyProspects: "50",
  manualMinutes: "12",
  assistedMinutes: "2",
  hourlyRate: "25",
  workingWeeks: "52",
};

export type OutreachImpactInput = keyof typeof outreachImpactDefaults;

export type OutreachImpactInputs = Record<OutreachImpactInput, string>;

export function readImpactInput(input: OutreachImpactInput, text: string) {
  const decimal = text.trim();

  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(decimal)) {
    return null;
  }

  const value = Number(decimal);

  if (!Number.isFinite(value)) {
    return null;
  }

  if ((input === "weeklyProspects" || input === "workingWeeks") && !Number.isSafeInteger(value)) {
    return null;
  }

  return input === "workingWeeks" && value > 52 ? null : value;
}

function finite(value: number) {
  return Number.isFinite(value) ? value : null;
}

export function calculateOutreachImpact(inputs: OutreachImpactInputs) {
  const prospects = readImpactInput("weeklyProspects", inputs.weeklyProspects);

  const manualMinutes = readImpactInput("manualMinutes", inputs.manualMinutes);

  const assistedMinutes = readImpactInput("assistedMinutes", inputs.assistedMinutes);

  const hourlyRate = readImpactInput("hourlyRate", inputs.hourlyRate);

  const weeks = readImpactInput("workingWeeks", inputs.workingWeeks);

  const minutesSaved =
    manualMinutes !== null && assistedMinutes !== null ? manualMinutes - assistedMinutes : null;

  const weeklyHours =
    minutesSaved !== null && prospects !== null ? finite((minutesSaved / 60) * prospects) : null;

  const annualValue =
    weeklyHours !== null && hourlyRate !== null && weeks !== null
      ? finite(weeklyHours * weeks * hourlyRate)
      : null;

  return { weeklyHours, annualValue };
}
