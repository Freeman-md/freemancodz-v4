import path from "node:path";
import { pathToFileURL } from "node:url";
import { compareBaseline, printResult, scanFormat } from "./check-results.mjs";
import { checkFileSizes } from "./file-size.mjs";
import { scanSource } from "./scan-source.mjs";
import { candidates, safeRead, sourceExtension } from "./source-files.mjs";

export { compareBaseline, printResult, scanFormat } from "./check-results.mjs";
export { scanSource } from "./scan-source.mjs";
export { safeCandidate, worktreeExists } from "./source-files.mjs";

export async function main(args = process.argv.slice(2), root = process.cwd()) {
  if (args.length !== 1 || !["source", "format"].includes(args[0])) {
    throw new Error("SCAN: use exactly one supported mode: source or format");
  }

  const baseline = JSON.parse(safeRead(root, "scripts/engineering/baseline.json"));

  const names = candidates(root);

  if (args[0] === "source") {
    const configuration = JSON.parse(safeRead(root, "tsconfig.json")).compilerOptions;

    if (
      JSON.stringify(configuration?.paths) !== JSON.stringify({ "@/*": ["./src/*"] }) ||
      configuration?.baseUrl
    ) {
      throw new Error(
        "SCAN: unsupported TypeScript alias/baseUrl configuration; update resolution coverage before verifying",
      );
    }

    const source = names.filter((name) => name.startsWith("src/") && sourceExtension.test(name));

    if (!source.length) {
      throw new Error("SCAN: no authored source files found");
    }

    const findings = scanSource(new Map(source.map((file) => [file, safeRead(root, file)])));

    console.log(
      `Parsed ${source.length} authored source files; generated/vendor files are terminal or external, not inspected.`,
    );

    const architecture = printResult(
      compareBaseline(findings, baseline.source),
      findings.length,
      "Architecture",
    );

    const size = checkFileSizes(root);

    return architecture || size;
  }

  const { findings, failures } = await scanFormat(root, names, baseline.format);

  console.log(`Checked ${names.length} safe tracked/untracked authored formatter candidates.`);

  return printResult(failures, findings.length, "Formatting");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 2;
    });
}
