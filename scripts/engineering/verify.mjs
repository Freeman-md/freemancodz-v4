import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  completeReport,
  executeStage,
  newReport,
  outsideReportPath,
  sourceIdentity,
  validateEvidence,
} from "./verification-evidence.mjs";
import { runVerificationStages } from "./verification-stages.mjs";

const root = process.cwd();

const [kind, ...args] = process.argv.slice(2);

try {
  if (kind === "evidence") {
    if (args.length !== 2 || !["quality", "acceptance"].includes(args[0])) {
      throw new Error("Use evidence quality|acceptance /outside/repository/report.json.");
    }

    const report = JSON.parse(await readFile(outsideReportPath(root, args[1]), "utf8"));

    validateEvidence(report, args[0], sourceIdentity(root));
    console.log(`Matching ${args[0]} evidence: PASS.`);
  } else {
    if (
      !["quality", "acceptance"].includes(kind) ||
      (args.length && (args.length !== 2 || args[0] !== "--report"))
    ) {
      throw new Error("Use quality|acceptance [--report /outside/repository/report.json].");
    }

    const target = outsideReportPath(
      root,
      args[1] ?? join(await mkdtemp(join(tmpdir(), "freemancodz-verify-")), `${kind}.json`),
    );

    const report = newReport(kind, sourceIdentity(root));

    await runVerificationStages(root, kind, report);

    await executeStage(report, "snapshot", async () => {
      if (JSON.stringify(report.identity) !== JSON.stringify(sourceIdentity(root))) {
        throw new Error(
          "Verification inputs changed during execution; rerun on a stable snapshot.",
        );
      }

      return { code: 0 };
    });
    let code = completeReport(report);

    if (code === 0) {
      try {
        validateEvidence(report, kind, sourceIdentity(root));
      } catch (error) {
        report.overall = "FAIL";
        code = 1;
        console.error(error.message);
      }
    }

    await writeFile(target, `${JSON.stringify(report, null, 2)}\n`, { flag: "wx", mode: 0o600 });
    for (const result of report.stages) {
      console.log(`${result.id}: ${result.status} (exit ${result.exitCode ?? "not executed"})`);
    }

    console.log(`${kind.toUpperCase()}: ${report.overall}. Evidence: ${target}`);
    process.exitCode = code;
  }
} catch (error) {
  console.error(`Verification BLOCKED: ${error.message}`);
  process.exitCode = 1;
}
