import { candidates, safeRead, safeSourcePath, sourceExtension } from "./source-files.mjs";

export const maxFileLines = 200;

export function sizeCandidate(file) {
  return (
    safeSourcePath(file) &&
    !(file.startsWith("prisma/migrations/") && file.endsWith(".sql")) &&
    (sourceExtension.test(file) ||
      /\.(?:css|scss|sass|less|sh|bash|zsh|prisma|sql)$/.test(file) ||
      /^\.githooks\/[^/.]+$/.test(file) ||
      /^\.github\/(?:workflows|actions)\/.*\.ya?ml$/.test(file))
  );
}

export function physicalLines(content) {
  if (!content.length) {
    return 0;
  }

  return content.split(/\r\n|\n|\r/).length - Number(/[\r\n]$/.test(content));
}

export function scanFileSizes(root) {
  const names = candidates(root, sizeCandidate);

  const overLimit = [];

  let largest = 0;

  for (const file of names) {
    const lines = physicalLines(safeRead(root, file, sizeCandidate));

    largest = Math.max(largest, lines);
    if (lines > maxFileLines) {
      overLimit.push({ file, lines });
    }
  }

  return { checked: names.length, largest, overLimit };
}

export function checkFileSizes(root) {
  const { checked, largest, overLimit } = scanFileSizes(root);

  for (const { file, lines } of overLimit) {
    console.error(`STD-009 ${file}: ${lines} lines (maximum ${maxFileLines}).`);
  }

  console.log(
    `File size: ${overLimit.length ? "FAIL" : "PASS"}; ${checked} code files, longest ${largest} lines.`,
  );

  return overLimit.length ? 1 : 0;
}
