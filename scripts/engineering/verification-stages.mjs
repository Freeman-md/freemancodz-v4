import { runVerificationFixture } from "./verification-fixture.mjs";
import { cleanEnvironment, executeStage, runProcess } from "./verification-evidence.mjs";
import { verifyPrerequisites } from "./verification-prerequisites.mjs";

export async function runVerificationStages(root, kind, report) {
  const stage = (id, action, options) => executeStage(report, id, action, options);

  const npm = (script, extra = []) =>
    runProcess("npm", ["run", script, ...extra], {
      cwd: root,
      env: {
        ...cleanEnvironment(),
        DATABASE_URL: "postgresql://synthetic@127.0.0.1:1/verification_no_connection",
      },
    });

  let helpers;

  let browser;

  try {
    const ready = await stage("prerequisites", () => verifyPrerequisites(root, kind), {
      blocked: true,
    });

    if (ready) {
      let generated = true;

      if (kind === "quality") {
        await stage("prisma-validate", () => npm("prisma:validate"));
        generated = await stage("prisma-generate", () => npm("prisma:generate"));
        for (const [id, command, extra] of [
          ["architecture", "check:architecture"],
          ["format", "check:format"],
          ["lint", "lint"],
          ["types", "typecheck", ["--", "--incremental", "false"]],
        ]) {
          await stage(id, () => npm(command, extra));
        }
      }

      if (generated) {
        const loaded = await stage("harness", async () => {
          await import("tsx");
          const imported = await import("../../tests/integration/disposable-postgres.ts");

          helpers = imported.default ?? imported;
          browser = await import("../../tests/e2e/run-portfolio.mjs");

          return { code: 0 };
        });

        if (!loaded) {
          throw new Error("Verification harness could not load; see harness stage.");
        }

        if (kind === "quality") {
          await stage("unit", () => npm("test:unit"), { tap: helpers.requirePassingTap });
          await stage("tooling", () => npm("test:engineering"), {
            tap: helpers.requirePassingTap,
          });
        } else {
          const browsersReady = await stage(
            "browser-prerequisites",
            async () => {
              await browser.browserPrerequisites();

              return { code: 0 };
            },
            { blocked: true },
          );

          if (!browsersReady) {
            throw new Error("Required browser prerequisites unavailable.");
          }
        }

        await runVerificationFixture({ stage, kind, report, helpers, browser });
      }
    }
  } catch (error) {
    if (!report.stages.some((entry) => entry.status === "BLOCKED" || entry.status === "FAIL")) {
      report.error = error.message;
    }

    console.error(`Verification could not finish: ${error.message}`);
  }
}
