import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { scanSource } from "../../scripts/engineering/check.mjs";

export const checkUrl = new URL("../../scripts/engineering/check.mjs", import.meta.url).href;

export const calendar = "src/infrastructure/google-calendar/types.ts";

export const meeting = "src/modules/meeting/types.ts";

export const consumer = "src/modules/assistant/service.ts";

export const inertCalendar =
  'export class CalendarAvailabilityError extends Error { constructor(cause?: unknown, readonly category: "provider" | "network" = "provider") { super("Unavailable", { cause }); } }';

export const inertMeeting =
  'export class MeetingBookingError extends Error { constructor(readonly code: "unavailable" | "conflict", cause?: unknown) { super("Unavailable", { cause }); } }';

export const scan = (files) => scanSource(new Map(Object.entries(files)));

export const rule = (files, expected) =>
  assert.ok(
    scan(files).some((finding) => finding.rule === expected),
    `Expected ${expected}`,
  );

export function childScan(files) {
  const program = `import { scanSource, printResult } from ${JSON.stringify(checkUrl)}; const findings = scanSource(new Map(${JSON.stringify(Object.entries(files))})); process.exitCode = printResult(findings, findings.length, 'Fixture');`;

  return spawnSync(process.execPath, ["--input-type=module", "-e", program], { encoding: "utf8" });
}
