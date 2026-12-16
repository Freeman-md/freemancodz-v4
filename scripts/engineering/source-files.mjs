import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import path from "node:path";

export const sourceExtension = /\.(?:[cm]?[jt]s|jsx|tsx)$/;

const formatExtension = /\.(?:[cm]?[jt]s|jsx|tsx|json|md|mdx|css|scss|ya?ml)$/;

const secretPart =
  /(^\.env|secret|credential|(?:^|[-_.])(?:tokens?|cookies?)(?:[-_.]|$)|private[-_.]?key|^\.aws$|^\.ssh$|\.(?:pem|key|p12|pfx)$)/i;

export function safeSourcePath(file) {
  const parts = file.split("/");

  if (parts.some((part) => secretPart.test(part) || part === "..") || path.isAbsolute(file)) {
    return false;
  }

  if (/^(?:node_modules|\.next|dist|coverage|src\/generated)(?:\/|$)/.test(file)) {
    return false;
  }

  return true;
}

export function safeCandidate(file) {
  return (
    safeSourcePath(file) &&
    formatExtension.test(file) &&
    (!file.includes("/") ||
      /^(src|tests|scripts|docs|prisma|\.github)\//.test(file) ||
      file === ".agents/skills/nextjs-architecture/SKILL.md")
  );
}

export function candidates(root, accepts = safeCandidate) {
  const names = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: root, encoding: "utf8" },
  );

  return [
    ...new Set(
      names.split("\0").filter((name) => name && accepts(name) && worktreeExists(root, name)),
    ),
  ].sort();
}

export function worktreeExists(root, file) {
  let current = root;

  try {
    for (const part of file.split("/")) {
      current = path.join(current, part);
      if (lstatSync(current).isSymbolicLink()) {
        return true; // Preserve it as a candidate so safeRead fails before following it.
      }
    }

    return true;
  } catch (error) {
    if (error.code === "ENOENT") {
      return false;
    }

    throw error;
  }
}

export function safeRead(root, file, accepts = safeCandidate) {
  if (!safeSourcePath(file) || !accepts(file)) {
    throw new Error(`SCAN: unsafe or unsupported path: ${file}`);
  }

  let current = root;

  for (const part of file.split("/")) {
    current = path.join(current, part);
    if (lstatSync(current).isSymbolicLink()) {
      throw new Error(`SCAN: symlink is not an inspected source file: ${file}`);
    }
  }

  return readFileSync(current, "utf8");
}
