import { spawn } from "node:child_process";

export function cleanEnvironment() {
  return {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR,
    LANG: "C.UTF-8",
    NODE_ENV: "development",
    NEXT_TELEMETRY_DISABLED: "1",
  };
}

export function runProcess(
  binary,
  args,
  { cwd, env = cleanEnvironment(), timeout = 300_000 } = {},
) {
  return new Promise((resolveResult, reject) => {
    const child = spawn(binary, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });

    let output = "";

    const timer = setTimeout(() => child.kill("SIGKILL"), timeout);

    child.stdout.on("data", (chunk) => {
      output += chunk;
    });
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    child.on("error", () => {
      clearTimeout(timer);
      reject(new Error("Required child process could not start."));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolveResult({
        code: code ?? 1,
        output: output.replace(/postgres(?:ql)?:\/\/[^\s'"<>]+/gi, "[database URL redacted]"),
      });
    });
  });
}
