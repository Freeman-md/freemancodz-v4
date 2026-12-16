import { spawn } from "node:child_process";

export type FixtureProcess = (
  command: string,
  args: string[],
  options?: { cwd?: string; env?: NodeJS.ProcessEnv; timeout?: number },
) => Promise<{ code: number; output: string }>;

export function fixtureProcess(
  environment: NodeJS.ProcessEnv,
  redact: (text: string) => string,
): FixtureProcess {
  return (command, args, options = {}) =>
    new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        cwd: options.cwd,
        env: options.env ?? environment,
        stdio: ["ignore", "pipe", "pipe"],
      });

      let output = "";

      const timer = setTimeout(() => child.kill("SIGKILL"), options.timeout ?? 300_000);

      child.stdout.on("data", (chunk) => {
        output += chunk;
      });
      child.stderr.on("data", (chunk) => {
        output += chunk;
      });
      child.on("error", () => {
        clearTimeout(timer);
        reject(new Error("Fixture child process could not start."));
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        resolve({ code: code ?? 1, output: redact(output) });
      });
    });
}

export function requirePassingTap(output: string) {
  const summary: Record<string, number> = {};

  for (const field of ["tests", "pass", "fail", "skipped", "cancelled"]) {
    const matches = [...output.matchAll(new RegExp(`^# ${field} (\\d+)$`, "gm"))];

    if (matches.length !== 1) {
      throw new Error("Missing, duplicate or incomplete root TAP summary.");
    }

    summary[field] = Number(matches[0][1]);
  }

  if (
    summary.tests < 1 ||
    summary.pass !== summary.tests ||
    summary.fail !== 0 ||
    summary.skipped !== 0 ||
    summary.cancelled !== 0
  ) {
    throw new Error(
      "Required tests did not all pass: zero tests, failures, skips or cancellation detected.",
    );
  }

  return summary;
}
