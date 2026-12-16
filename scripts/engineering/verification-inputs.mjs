import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { sizeCandidate } from "./file-size.mjs";

const secretPart =
  /(^\.env|secret|credential|(?:^|[-_.])(?:tokens?|cookies?)(?:[-_.]|$)|private[-_.]?key|^\.(?:aws|ssh|npmrc|netrc)$|\.(?:pem|key|p12|pfx|crt|cer|der|p8)$)/i;

const rootInputs = new Set([
  "AGENTS.md",
  "README.md",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "next-env.d.ts",
  "next.config.ts",
  "eslint.config.mjs",
  "postcss.config.mjs",
  "tailwind.config.ts",
  "prisma.config.ts",
  ".gitignore",
  ".prettierignore",
  ".prettierrc.json",
]);

export function identityCandidate(file) {
  const parts = file.split("/");

  return (
    !isAbsolute(file) &&
    !parts.some((part) => part === ".." || secretPart.test(part)) &&
    !/^(?:node_modules|\.next|dist|coverage|src\/generated)(?:\/|$)/.test(file) &&
    !file.startsWith("docs/engineering/setup/") &&
    file !== "docs/engineering/ENGINEERING_SETUP_STATUS.md" &&
    (sizeCandidate(file) ||
      rootInputs.has(file) ||
      file === ".githooks/pre-commit" ||
      (/^(src|tests|scripts|prisma|docs|\.github)\//.test(file) &&
        /\.(?:[cm]?[jt]s|jsx|tsx|json|md|mdx|css|scss|ya?ml|prisma|sql|toml)$/.test(file)) ||
      (/^public\//.test(file) &&
        /\.(?:html|svg|png|jpe?g|webp|gif|ico|woff2?|zip|txt|xml|json)$/.test(file)) ||
      file === ".agents/skills/nextjs-architecture/SKILL.md") &&
    !/\.(?:tsbuildinfo|log)$/.test(file)
  );
}

export function sourceIdentity(root) {
  const git = (args) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();

  const files = [];

  for (const file of [
    ...new Set(git(["ls-files", "--cached", "--others", "--exclude-standard", "-z"]).split("\0")),
  ]
    .filter(Boolean)
    .sort()) {
    if (!identityCandidate(file)) {
      continue;
    }

    let current = root;

    try {
      for (const part of file.split("/")) {
        current = join(current, part);
        if (lstatSync(current).isSymbolicLink()) {
          throw new Error("Evidence inputs may not follow symlinks.");
        }
      }

      files.push({
        path: file,
        sha256: createHash("sha256").update(readFileSync(current)).digest("hex"),
      });
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }
  }

  if (!files.length) {
    throw new Error("No safe verification inputs found.");
  }

  return {
    revision: git(["rev-parse", "HEAD"]),
    digest: createHash("sha256")
      .update(files.map((file) => `${file.path}\0${file.sha256}\n`).join(""))
      .digest("hex"),
    files,
    migrationCount: files.filter((file) =>
      /^prisma\/migrations\/\d+_[^/]+\/migration\.sql$/.test(file.path),
    ).length,
  };
}

export function outsideReportPath(root, requested) {
  const target = resolve(requested);

  const parent = realpathSync(dirname(target));

  const actual = join(parent, basename(target));

  const rel = relative(realpathSync(root), actual);

  if (!rel || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))) {
    throw new Error("Evidence must be outside the repository.");
  }

  if ([target, actual].some((file) => file.split("/").some((part) => secretPart.test(part)))) {
    throw new Error("Unsafe evidence path.");
  }

  try {
    if (lstatSync(actual).isSymbolicLink()) {
      throw new Error("Evidence paths may not be symlinks.");
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  return actual;
}
