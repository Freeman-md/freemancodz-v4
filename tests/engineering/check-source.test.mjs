import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compareBaseline, main } from "../../scripts/engineering/check.mjs";
import { consumer, scan, rule, childScan } from "./checker-fixtures.mjs";

for (const expression of [
  "process.env.VALUE",
  'process["env"]["VALUE"]',
  "globalThis.process.env.VALUE",
  "process.env[key]",
  "const values = process.env",
  "const { VALUE } = process.env",
]) {
  test(`direct configuration rejects ${expression}`, () => {
    rule({ "src/app/api/demo/route.ts": expression + ";" }, "ARC-009");
  });
}

test("dotenv belongs only to the infrastructure target loader; central env and subprocess forwarding pass", () => {
  rule(
    { "src/entrypoints/demo.ts": 'import { config as load } from "dotenv"; load();' },
    "ARC-009",
  );
  rule({ "src/app/api/demo/route.ts": 'await import("dotenv/config");' }, "ARC-009");
  assert.deepEqual(
    scan({
      "src/infrastructure/config/portfolio-database.ts":
        'const { config } = await import("dotenv"); verifyPortfolioTarget("development", {}, process.env);',
      "src/entrypoints/demo.ts":
        'import { spawnSync } from "node:child_process"; spawnSync("node", [], { env: { ...process.env, DATABASE_URL: connection } });',
    }),
    [],
  );
  rule({ "src/entrypoints/demo.ts": "const copied = { ...process.env };" }, "ARC-009");
});

test("new suppressions and parallel source roots fail without scanning strings", () => {
  rule({ [consumer]: "// eslint-disable-next-line no-unused-vars\nconst x = 1;" }, "STD-024");
  rule({ "src/server/db.ts": "export const x = 1;" }, "ARC-002");
  assert.deepEqual(scan({ [consumer]: 'const text = "eslint-disable";' }), []);
});

test("parse failure, unresolved and unsupported imports are errors, not empty successful scans", async () => {
  for (const code of [
    "const x = ;",
    'import { x } from "./missing";',
    "const x = import(target);",
    'import x = require("thing");',
    'import "#internal";',
    'import "file:///uninspected.ts";',
  ]) {
    assert.throws(() => scan({ [consumer]: code }), /SCAN:/);
  }

  await assert.rejects(main(["all"]), /supported mode/);
  const child = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("../../scripts/engineering/check.mjs", import.meta.url)), "unsupported"],
    { encoding: "utf8" },
  );

  assert.equal(child.status, 2);
  assert.match(child.stderr, /supported mode/);
  console.log("Fixture process: unsupported mode = exit 2");
});

test("ES module extensions and emitted .js spellings retain ownership checks", () => {
  for (const [specifier, target] of [
    ["../../app/example.mjs", "src/app/example.mts"],
    ["../../app/example.cjs", "src/app/example.cts"],
    ["../../app/example.js", "src/app/example.ts"],
    ["../../app/example", "src/app/example/index.ts"],
  ]) {
    rule(
      {
        "src/modules/demo/service.mts": `import { x } from "${specifier}";`,
        [target]: "export const x = 1;",
      },
      "ARC-003",
    );
  }
});

test("node:process named env, default and namespace aliases cannot hide direct configuration", () => {
  for (const code of [
    'import { env as settings } from "node:process";',
    'import processAlias from "node:process"; const x = processAlias["env"]["VALUE"];',
    'import * as platform from "process"; const x = platform.env[key];',
  ]) {
    rule({ "src/app/api/demo/route.ts": code }, "ARC-009");
  }
});

test("each source detector produces a real non-zero process exit and rule-specific diagnostics", () => {
  const cases = [
    ["ARC-002", { "src/server/example.ts": "export const x = 1;" }],
    ["ARC-003", { [consumer]: 'import "../../app/example";', "src/app/example.ts": "export {};" }],
    ["ARC-004", { "src/app/_demo/Panel.tsx": '"use client"; import "node:fs";' }],
    [
      "ARC-006",
      {
        [consumer]: 'import { Client } from "@/infrastructure/client";',
        "src/infrastructure/client.ts": "export class Client {}",
      },
    ],
    [
      "ARC-007",
      {
        [consumer]: 'import { helper } from "../meeting/helper";',
        "src/modules/meeting/helper.ts": "export const helper = 1;",
      },
    ],
    ["ARC-009", { "src/app/api/demo/route.ts": "const value = process.env.VALUE;" }],
    ["STD-024", { [consumer]: "// @ts-nocheck\nexport {};" }],
  ];

  for (const [expected, files] of cases) {
    const child = childScan(files);

    assert.equal(child.status, 1, child.stderr);
    assert.match(child.stderr, new RegExp(expected));
    console.log(`Fixture process: ${expected} = exit 1`);
  }
});

test("a second dotenv call cannot reuse the original loader baseline", () => {
  const file = "src/entrypoints/maintenance/demo.ts";

  const one = scan({ [file]: 'import { config } from "dotenv"; function run() { config(); }' });

  const entry = { ...one[0], id: "GAP-test", count: 1 };

  assert.deepEqual(compareBaseline(one, [entry]), []);
  const two = scan({
    [file]: 'import { config } from "dotenv"; function run() { config(); config(); }',
  });

  assert.ok(compareBaseline(two, [entry]).length);
});

test("suppression detection distinguishes JSX/template raw text from actual comments", () => {
  const file = "src/app/_demo/Panel.tsx";

  for (const code of [
    "export const Panel = () => <div>// eslint-disable-next-line no-console</div>;",
    "const text = `value ${value} // eslint-disable-next-line no-console`;",
    "const text = `// eslint-disable ${value} /* @ts-ignore */`;",
    'const text = "/* eslint-disable */";',
    "// Mentioning eslint-disable in an explanation is not a directive.\nexport {};",
  ]) {
    assert.deepEqual(scan({ [file]: code }), [], code);
  }

  for (const code of [
    "export const Panel = () => <div>{/* eslint-disable */}</div>;",
    "const text = `value ${ /* eslint-disable */ value }`;",
    "// eslint-disable\nexport {};",
    "export {}; // eslint-disable",
    "const value = /* @ts-ignore */ 1;",
    "export {};\n// eslint-disable",
  ]) {
    rule({ [file]: code }, "STD-024");
  }
});
