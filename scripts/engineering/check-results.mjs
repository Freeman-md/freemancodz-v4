import { createHash } from "node:crypto";
import prettier from "prettier";
import { safeRead } from "./source-files.mjs";

export function compareBaseline(findings, entries) {
  const key = ({ line, hint, id, count, ...entry }) =>
    JSON.stringify(
      Object.fromEntries(Object.entries(entry).sort(([a], [b]) => a.localeCompare(b))),
    );

  const observed = new Map();

  for (const finding of findings) {
    const k = key(finding);

    observed.set(k, (observed.get(k) ?? 0) + 1);
  }

  const expected = new Map();

  for (const entry of entries) {
    if (entry.count !== 1 || expected.has(key(entry))) {
      throw new Error("BASELINE: entries must be unique exact single occurrences");
    }

    expected.set(key(entry), entry);
  }

  const failures = findings.filter(
    (finding) => (observed.get(key(finding)) ?? 0) !== (expected.get(key(finding))?.count ?? 0),
  );

  for (const [k, entry] of expected) {
    if (!observed.has(k)) {
      failures.push({
        ...entry,
        hint: `STALE BASELINE ${entry.id}: remove only after reviewing the resolved finding; never regenerate.`,
      });
    }
  }

  return failures;
}

export async function scanFormat(root, names, baseline) {
  const config = JSON.parse(safeRead(root, ".prettierrc.json"));

  const findings = [];

  for (const file of names) {
    const content = safeRead(root, file);

    let formatted;

    try {
      formatted = await prettier.check(content, { ...config, filepath: file });
    } catch {
      throw new Error(`SCAN: formatter parse failed in ${file}`);
    }

    if (!formatted) {
      findings.push({
        rule: "STD-004",
        file,
        sha256: createHash("sha256").update(content).digest("hex"),
        hint: "Format this exact file; changed legacy content must satisfy Prettier.",
      });
    }
  }

  return { findings, failures: compareBaseline(findings, baseline) };
}

export function printResult(failures, count, label) {
  for (const finding of failures) {
    console.error(
      `${finding.rule} ${finding.file}${finding.line ? `:${finding.line}` : ""}: ${finding.imported ?? finding.name ?? finding.sha256 ?? ""} ${finding.hint}`,
    );
  }

  console.log(
    `${label}: ${failures.length ? "FAIL" : "PASS (non-regression only)"}; ${count} observed findings, ${failures.length} new/increased/stale findings.`,
  );

  return failures.length ? 1 : 0;
}
