import { access, copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { withDisposablePostgres } from "../integration/disposable-postgres.ts";
import { runPortfolioBrowserSession } from "./portfolio-browser-session.mjs";

const browserTests = [
  "tests/e2e/portfolio.test.ts",
  "tests/e2e/public-navigation.test.ts",
  "tests/e2e/service-share-pages.test.ts",
  "tests/e2e/workflow-handoffs.test.ts",
  "tests/e2e/shopping-handoff.test.ts",
  "tests/e2e/workflow-costs.test.ts",
  "tests/e2e/services-offer.test.ts",
  "tests/e2e/enquiry-walkthrough.test.ts",
  "tests/e2e/shopping-walkthrough.test.ts",
  "tests/e2e/toolkit-signup.test.ts",
  "tests/e2e/assessment-checkout.test.ts",
  "tests/e2e/study-abroad.test.ts",
];

const browserFixtures = [
  ...browserTests,
  "tests/e2e/assessment-checkout-fixture.ts",
  "tests/e2e/workflow-review-journey.ts",
  "tests/e2e/assessment-legacy-checkout.ts",
  "tests/e2e/booking-browser.ts",
  "tests/e2e/booking-calendar-provider.mjs",
  "tests/e2e/booking-content-provider.mjs",
  "tests/e2e/booking-fixture-control.mjs",
  "tests/e2e/booking-payment-provider.mjs",
  "tests/e2e/booking-provider-fixtures.mjs",
  "tests/e2e/browser.config.ts",
  "tests/e2e/fixtures/portfolio-clip.webm",
  "tests/e2e/featured-work-touch.ts",
  "tests/e2e/homepage.mjs",
  "tests/e2e/study-abroad-booking-journey.ts",
  "tests/e2e/study-abroad-browser-journey.ts",
  "tests/e2e/study-abroad-providers.mjs",
  "tests/e2e/work.mjs",
  "tests/e2e/work-catalogue-journey.mjs",
  "tests/e2e/work-media-journey.mjs",
  "tests/e2e/work-navigation-journey.mjs",
  "tests/integration/disposable-target.ts",
];

export async function browserPrerequisites() {
  try {
    const browsers = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");

    await access(process.env.CHROMIUM_EXECUTABLE ?? browsers.chromium.executablePath());
    await access(process.env.WEBKIT_EXECUTABLE ?? browsers.webkit.executablePath());
  } catch {
    throw new Error(
      "Matching Playwright module/browser prerequisites are unavailable. Set PLAYWRIGHT_MODULE and, when needed, CHROMIUM_EXECUTABLE and WEBKIT_EXECUTABLE to the verified installed engines.",
    );
  }
}

export async function runStagedPortfolio(fixture, mode = "all") {
  const root = process.cwd();

  const temporary = await mkdtemp("/tmp/freemancodz-browser-");

  const app = join(temporary, "app");

  try {
    const environment = {
      ...fixture.environment,
      NODE_ENV: "production",
      PLAYWRIGHT_MODULE: process.env.PLAYWRIGHT_MODULE ?? "playwright",
      CHROMIUM_EXECUTABLE: process.env.CHROMIUM_EXECUTABLE,
      WEBKIT_EXECUTABLE: process.env.WEBKIT_EXECUTABLE,
    };

    const command = async (label, binary, args, cwd = app, env = environment) => {
      const result = await fixture.run(binary, args, {
        cwd,
        env,
        timeout: 300_000,
      });

      process.stdout.write(result.output);
      console.log(`${label}: exit ${result.code}`);
      if (result.code !== 0) {
        throw Object.assign(new Error(`${label} failed; see redacted diagnostics above.`), {
          exitCode: result.code,
        });
      }

      return result.output;
    };

    await command(
      "Stage portfolio",
      process.execPath,
      ["tests/e2e/stage-portfolio.mjs", app],
      root,
    );
    await command("Generate portfolio", process.execPath, [
      "node_modules/prisma/build/index.js",
      "generate",
    ]);
    if (mode !== "build-only") {
      for (const file of browserFixtures) {
        await mkdir(join(app, file, ".."), { recursive: true });
        await copyFile(resolve(file), join(app, file));
      }

      await writeFile(
        join(app, "public/images/__engineering_fixture.json"),
        JSON.stringify({ fixture: environment.FREEMANCODZ_FIXTURE_ID }),
      );
    }

    await command("Build portfolio", process.execPath, [
      "node_modules/next/dist/bin/next",
      "build",
      "--webpack",
    ]);

    if (mode === "build-only") {
      return { code: 0 };
    }

    return await runPortfolioBrowserSession({ app, environment, fixture, command, browserTests });
  } finally {
    await rm(temporary, { recursive: true, force: true });
    console.log("Only the task-created browser staging directory was removed.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const mode = process.argv[2]?.slice(2) ?? "all";

    if (process.argv.length > 3 || !["all", "browser-only", "build-only"].includes(mode)) {
      throw new Error("Use no argument, --browser-only, or --build-only.");
    }

    if (mode !== "build-only") {
      await browserPrerequisites();
    }

    await withDisposablePostgres(async (fixture) => {
      console.log(`Applied ${await fixture.prepare()} committed migrations and fixture seed.`);
      await runStagedPortfolio(fixture, mode);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
