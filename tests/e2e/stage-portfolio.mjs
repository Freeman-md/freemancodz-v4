import { execFileSync } from "node:child_process";
import { copyFile, lstat, mkdir, symlink } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const [, , location] = process.argv;

const target = resolve(location ?? "");

if (!location || (!target.startsWith("/private/tmp/") && !target.startsWith("/tmp/"))) {
  throw new Error("Use a new disposable /tmp directory for the portfolio build.");
}

await mkdir(target);
const paths = new Set(
  execFileSync("git", ["ls-files", "-z", "-co", "--exclude-standard"]).toString().split("\0"),
);

const rootFiles = new Set([
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "next.config.ts",
  "postcss.config.mjs",
  "tailwind.config.ts",
  "prisma.config.ts",
]);

const sensitive =
  /(^\.env|secret|credential|(?:^|[-_.])(?:tokens?|cookies?)(?:[-_.]|$)|private[-_.]?key|\.(?:pem|key|p12|pfx)$)/i;

for (const path of paths) {
  if (
    !path ||
    path.split("/").some((part) => sensitive.test(part)) ||
    !(rootFiles.has(path) || /^(src|prisma|public)\//.test(path))
  ) {
    continue;
  }

  let exists = true;

  let current = ".";

  for (const part of path.split("/")) {
    current = join(current, part);
    const info = await lstat(current).catch((error) => {
      if (error.code === "ENOENT") {
        return null;
      }

      throw error;
    });

    if (!info) {
      exists = false;
      break;
    }

    if (info.isSymbolicLink()) {
      throw new Error(`Refusing a symlink in staged source: ${path}`);
    }
  }

  if (!exists || !(await lstat(path)).isFile()) {
    continue;
  }

  const destination = join(target, path);

  await mkdir(dirname(destination), { recursive: true });
  await copyFile(path, destination);
}

// Reuse installed packages without copying 1.2 GiB or running install hooks.
await symlink(resolve("node_modules"), join(target, "node_modules"), "dir");
