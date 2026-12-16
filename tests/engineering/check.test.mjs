import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calendar,
  meeting,
  consumer,
  inertCalendar,
  inertMeeting,
  scan,
  rule,
  childScan,
} from "./checker-fixtures.mjs";

test("compliant owned code, type ports, public types and inert errors pass without uniform layers", () => {
  const files = {
    [consumer]:
      'import { local } from "./local"; import type { Port } from "@/infrastructure/openai/types"; import type { Meeting } from "../meeting"; import { CalendarAvailabilityError } from "@/infrastructure/google-calendar/types"; import { MeetingBookingError } from "../meeting/types";',
    "src/modules/assistant/local.ts": "export function local() { return 1; }",
    "src/infrastructure/openai/types.ts": "export type Port = { run(): void };",
    [calendar]: inertCalendar,
    [meeting]: inertMeeting + " export type Meeting = { id: string };",
    "src/modules/meeting/index.ts": 'export type { Meeting } from "./types";',
    "src/modules/composition.ts": 'import { createClient } from "@/infrastructure/openai/client";',
    "src/infrastructure/openai/client.ts":
      'import OpenAI from "openai"; export const createClient = () => new OpenAI();',
    "src/app/page.tsx": 'import { client } from "@/modules/composition";',
  };

  assert.deepEqual(scan(files), []);
  const child = childScan(files);

  assert.equal(child.status, 0, child.stderr);
  assert.match(child.stdout, /PASS/);
  console.log("Fixture process: compliant = exit 0");
});

for (const syntax of [
  'import { x } from "@/app/example";',
  'import { x } from "../../app/example";',
  'export { x as y } from "../../app/example";',
  'export * from "../../app/example";',
  'import {} from "../../app/example";',
  'export {} from "../../app/example";',
  'const x = import("../../app/example");',
  'const x = require("../../app/example");',
  'type X = import("../../app/example").X;',
]) {
  test(`forbidden module direction resolves ${syntax}`, () => {
    rule(
      { [consumer]: syntax, "src/app/example.ts": "export const x = 1; export type X = string;" },
      "ARC-003",
    );
  });
}

test("infrastructure business runtime edges and improper composition consumers fail", () => {
  rule(
    {
      "src/infrastructure/client.ts": 'import { service } from "../modules/assistant/service";',
      [consumer]: "export const service = 1;",
    },
    "ARC-003",
  );
  rule(
    {
      [consumer]: 'import { service } from "../composition";',
      "src/modules/composition.ts": "export const service = 1;",
    },
    "ARC-003",
  );
});

test("private module helpers and runtime client imports fail; explicit technical types pass", () => {
  const target = "src/infrastructure/resend/client.ts";

  const files = {
    [consumer]: 'import { ResendClientError } from "@/infrastructure/resend/client";',
    [target]: "export class ResendClientError extends Error {}",
  };

  rule(files, "ARC-006");
  assert.deepEqual(
    scan({
      ...files,
      [consumer]: 'import type { ResendClientError } from "@/infrastructure/resend/client";',
    }),
    [],
  );
  rule(
    {
      [consumer]: 'import { helper } from "../meeting/helper";',
      "src/modules/meeting/helper.ts": "export const helper = () => 1;",
    },
    "ARC-007",
  );
  const child = childScan(files);

  assert.equal(child.status, 1);
  assert.match(child.stderr, /ARC-006.*src\/modules\/assistant\/service.ts:1/);
  console.log("Fixture process: runtime client import = exit 1, ARC-006 diagnostic");
});

test("inline type bindings remain distinct from value and duplicate bindings", () => {
  const target = "src/modules/meeting/index.ts";

  const files = {
    [consumer]: 'import { type Port, run, run as retry } from "../meeting";',
    [target]: "export type Port = {}; export const run = () => 1;",
  };

  const findings = scan(files);

  assert.equal(findings.length, 2);
  assert.deepEqual(
    findings.map((f) => [f.imported, f.local]),
    [
      ["run", "run"],
      ["run", "retry"],
    ],
  );
});

test("D2 rejects altered inert files, runtime graphs, constructors, exports and unbounded codes", () => {
  for (const corrupted of [
    inertCalendar + " export const client = new Client();",
    inertCalendar + ' import "server-only";',
    inertCalendar.replace(
      'super("Unavailable", { cause });',
      'fetch("https://example.invalid"); super("Unavailable", { cause });',
    ),
    inertCalendar.replace(
      'super("Unavailable", { cause });',
      "super(process.env.VALUE, { cause });",
    ),
    inertCalendar.replace('"provider" | "network"', "string"),
    inertCalendar + " export function helper() {}",
    "export class CalendarAvailabilityError extends Error {}",
    inertCalendar.replace("constructor(", "static value = run(); constructor("),
  ]) {
    rule(
      {
        [consumer]:
          'import { CalendarAvailabilityError } from "@/infrastructure/google-calendar/types";',
        [calendar]: corrupted,
      },
      "ARC-006",
    );
  }

  rule(
    {
      [consumer]:
        'import { CalendarAvailabilityError } from "@/infrastructure/google-calendar/types";',
      [calendar]: inertCalendar + ' import { MeetingBookingError } from "@/modules/meeting/types";',
      [meeting]: inertMeeting + " export const provider = run();",
    },
    "ARC-006",
  );
  rule(
    {
      [consumer]: 'import { helper } from "@/infrastructure/google-calendar/types";',
      [calendar]: inertCalendar,
    },
    "ARC-006",
  );
});

test("cross-capability type imports use named exports from a public entry", () => {
  const provider = {
    "src/modules/meeting/service.ts": "export type Port = { run(): void };",
    "src/modules/meeting/public-types.ts": 'export type { Port } from "./service";',
  };

  assert.deepEqual(
    scan({ ...provider, [consumer]: 'import type { Port } from "../meeting/public-types";' }),
    [],
  );
  for (const syntax of [
    'import type { Port } from "../meeting/service";',
    'import type { Port } from "@/modules/meeting/service";',
    'import type * as Port from "../meeting/public-types";',
    'import { Port } from "../meeting/public-types";',
  ]) {
    rule({ ...provider, [consumer]: syntax }, "ARC-007");
  }
});
