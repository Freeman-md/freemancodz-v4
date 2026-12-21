import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateOutreachImpact,
  outreachImpactDefaults,
  readImpactInput,
} from "@/app/services-old/_components/outreach-impact";

test("the default projection uses unrounded weekly hours to calculate annual time value", () => {
  const impact = calculateOutreachImpact(outreachImpactDefaults);

  assert.equal(impact.weeklyHours?.toFixed(2), "8.33");
  assert.equal(impact.annualValue?.toFixed(0), "10833");
});

test("the projection reflects edits to volume, effort, hourly rate and working weeks", () => {
  assert.deepEqual(
    calculateOutreachImpact({
      weeklyProspects: "120",
      manualMinutes: "15",
      assistedMinutes: "3",
      hourlyRate: "42.50",
      workingWeeks: "48",
    }),
    { weeklyHours: 24, annualValue: 48960 },
  );
});

test("blank or invalid inputs suspend only the values that use them", () => {
  const blankRate = calculateOutreachImpact({ ...outreachImpactDefaults, hourlyRate: "" });

  const invalidWeeks = calculateOutreachImpact({ ...outreachImpactDefaults, workingWeeks: "53" });

  const invalidVolume = calculateOutreachImpact({
    ...outreachImpactDefaults,
    weeklyProspects: "3.5",
  });

  assert.equal(blankRate.annualValue, null);
  assert.equal(blankRate.weeklyHours?.toFixed(2), "8.33");
  assert.equal(invalidWeeks.annualValue, null);
  assert.equal(invalidWeeks.weeklyHours?.toFixed(2), "8.33");
  assert.equal(invalidVolume.weeklyHours, null);
  assert.equal(invalidVolume.annualValue, null);
  assert.deepEqual(calculateOutreachImpact({ ...outreachImpactDefaults, assistedMinutes: "" }), {
    weeklyHours: null,
    annualValue: null,
  });
});

test("the projection preserves increases and zero-valued results", () => {
  assert.deepEqual(
    calculateOutreachImpact({
      weeklyProspects: "60",
      manualMinutes: "4",
      assistedMinutes: "6",
      hourlyRate: "25",
      workingWeeks: "52",
    }),
    { weeklyHours: -2, annualValue: -2600 },
  );
  assert.equal(
    calculateOutreachImpact({ ...outreachImpactDefaults, hourlyRate: "0" }).annualValue,
    0,
  );
  const zeroBaseline = calculateOutreachImpact({ ...outreachImpactDefaults, manualMinutes: "0" });

  assert.equal(zeroBaseline.weeklyHours?.toFixed(2), "-1.67");
});

test("form values accept plain decimals and whole counts in their advertised units", () => {
  assert.equal(readImpactInput("manualMinutes", ".5"), 0.5);
  assert.equal(readImpactInput("hourlyRate", "-25"), null);
  assert.equal(readImpactInput("hourlyRate", "0x19"), null);
  assert.equal(readImpactInput("weeklyProspects", "1.5"), null);
  assert.equal(readImpactInput("workingWeeks", "52"), 52);
});
