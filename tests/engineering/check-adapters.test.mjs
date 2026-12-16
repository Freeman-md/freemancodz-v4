import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { meeting, scan, rule } from "./checker-fixtures.mjs";

test("adapter concrete infrastructure/repository imports fail while central getters pass", () => {
  for (const target of [
    "src/infrastructure/database/prisma.ts",
    "src/infrastructure/openai/client.ts",
    "src/modules/meeting/repository.ts",
  ]) {
    rule(
      {
        "src/app/api/demo/route.ts": `import { x } from "@/${target.slice(4, -3)}";`,
        [target]: "export const x = 1;",
      },
      "ARC-002",
    );
  }

  assert.deepEqual(
    scan({
      "src/app/api/demo/route.ts": 'import { getValue } from "@/infrastructure/config/env";',
      "src/infrastructure/config/env.ts": "export const getValue = () => process.env.VALUE;",
    }),
    [],
  );
});

test("browser transitives include re-exports and static dynamic imports", () => {
  for (const link of ['export { x } from "./bridge";', 'const x = import("./bridge");']) {
    rule(
      {
        "src/app/_demo/Panel.tsx": '"use client"; import "./helper";',
        "src/app/_demo/helper.ts": link,
        "src/app/_demo/bridge.ts": 'import { x } from "@/infrastructure/client";',
        "src/infrastructure/client.ts": "export const x = 1;",
      },
      "ARC-004",
    );
  }

  rule(
    {
      "src/app/_demo/Panel.tsx":
        '"use client"; import type { Private } from "@/modules/meeting/types";',
      [meeting]: "export type Private = {};",
    },
    "ARC-004",
  );
});

test("browser code cannot consume obvious Node built-ins", () => {
  for (const specifier of ["node:fs", "fs", "node:child_process", "node:process"]) {
    rule(
      { "src/app/_demo/Panel.tsx": `"use client"; import * as platform from "${specifier}";` },
      "ARC-004",
    );
  }
});

test("adapter runtime repository/service imports include relative plural and suffixed paths", () => {
  for (const target of [
    "src/modules/portfolio/repositories/public-portfolio.repository.ts",
    "src/modules/portfolio/services/public-portfolio.service.ts",
    "src/modules/portfolio/public-portfolio.repository.ts",
    "src/modules/portfolio/public-portfolio.service.ts",
  ]) {
    for (const file of ["src/app/page.tsx", "src/entrypoints/maintenance/job.ts"]) {
      const specifier = path.posix.relative(path.posix.dirname(file), target).replace(/\.ts$/, "");

      const files = {
        [file]: `import { Implementation } from "${specifier}";`,
        [target]: "export class Implementation {}",
      };

      rule(files, "ARC-002");
      assert.deepEqual(
        scan({ ...files, [file]: `import type { Implementation } from "${specifier}";` }),
        [],
      );
    }
  }

  assert.deepEqual(
    scan({
      "src/app/page.tsx":
        'import { technologyLabels } from "../modules/portfolio/data/technology-labels";',
      "src/modules/portfolio/data/technology-labels.ts": "export const technologyLabels = {};",
      "src/modules/composition.ts":
        'import { Repository } from "./portfolio/repositories/public-portfolio.repository";',
      "src/modules/portfolio/repositories/public-portfolio.repository.ts":
        "export class Repository {}",
    }),
    [],
  );
});

test("route Server Actions preserve the client boundary", () => {
  const action = "src/app/_demo/actions.ts";

  const files = {
    "src/app/_demo/Panel.tsx": '"use client"; import { submit } from "./actions";',
    "src/modules/composition.ts": "export const service = {};",
  };

  const body =
    'import { service } from "@/modules/composition"; export async function submit() { return service; }';

  assert.deepEqual(scan({ ...files, [action]: `"use server"; ${body}` }), []);
  rule({ ...files, [action]: `${body} "use server";` }, "ARC-004");
});

test("named module barrels preserve the construction boundary", () => {
  const files = {
    "src/modules/demo/index.ts":
      'export { DemoService as Service } from "./service"; export { label } from "./label";',
    "src/modules/demo/service.ts": "export class DemoService {}",
    "src/modules/demo/label.ts": 'export const label = "Demo";',
  };

  assert.deepEqual(
    scan({ ...files, "src/app/page.tsx": 'import { label } from "@/modules/demo";' }),
    [],
  );
  rule({ ...files, "src/app/page.tsx": 'import { Service } from "@/modules/demo";' }, "ARC-002");
  assert.deepEqual(
    scan({ ...files, "src/modules/composition.ts": 'import { Service } from "./demo";' }),
    [],
  );
});

test("service routes cannot import homepage-private styles or mount their own site shell", () => {
  const page = "src/app/services/assessment/book/page.tsx";

  const layout = "src/app/services/layout.tsx";

  const shell = "src/app/_components/layout/SiteLayout.tsx";

  const shared = "src/app/_components/service/ServiceIntro.tsx";

  rule({ [page]: 'import "../../../_portfolio/homepage.css";' }, "ADR-0007");
  rule(
    {
      [page]: 'import { SiteLayout } from "@/app/_components/layout/SiteLayout";',
      [shell]: "export function SiteLayout() {}",
    },
    "ADR-0007",
  );
  assert.deepEqual(
    scan({
      [page]: 'import { ServiceIntro } from "@/app/_components/service/ServiceIntro";',
      [layout]: 'import { SiteLayout } from "@/app/_components/layout/SiteLayout";',
      [shell]: "export function SiteLayout() {}",
      [shared]: "export function ServiceIntro() {}",
    }),
    [],
  );
});
