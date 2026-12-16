import ts from "typescript";
import { checkClientBoundary } from "./client-boundary.mjs";
import { checkOwnership } from "./ownership-rules.mjs";
import { sourceComments } from "./source-ast.mjs";
import { collectSourceImports } from "./source-imports.mjs";

export function scanSource(files) {
  const findings = [];

  const parsed = new Map();

  const add = (rule, file, node, details, hint) => {
    const sf = parsed.get(file);

    findings.push({
      rule,
      file,
      ...details,
      line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1,
      hint,
    });
  };

  for (const [file, content] of files) {
    const sf = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);

    if (sf.parseDiagnostics.length) {
      throw new Error(`SCAN: parse failed in ${file}`);
    }

    parsed.set(file, sf);
    if (
      !/^src\/(app|modules|infrastructure|entrypoints|contracts)\//.test(file) &&
      file !== "src/proxy.ts"
    ) {
      add(
        "ARC-002",
        file,
        sf,
        { kind: "source-root" },
        "Use an accepted production owner; do not introduce a parallel source root.",
      );
    }

    for (const comment of sourceComments(sf)) {
      if (
        /^\/[/*]+\s*(?:eslint-disable(?:-next-line|-line)?|@ts-(?:ignore|expect-error|nocheck)|prettier-ignore)(?:\s|$|\*\/)/.test(
          comment.text,
        )
      ) {
        add(
          "STD-024",
          file,
          { getStart: () => comment.pos },
          { kind: "suppression", offset: comment.pos },
          "No suppression approval is registered; use the scoped exception/ADR review process.",
        );
      }
    }
  }

  const edges = collectSourceImports(files, parsed, add);

  checkOwnership(edges, parsed, add);
  checkClientBoundary(edges, parsed, add);

  return findings;
}
