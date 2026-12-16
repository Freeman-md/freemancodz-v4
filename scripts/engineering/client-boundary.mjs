import { isBuiltin } from "node:module";
import ts from "typescript";
import { vendor } from "./ownership-rules.mjs";

export function checkClientBoundary(edges, parsed, add) {
  const clients = [...parsed]
    .filter(([, sf]) =>
      sf.statements.some(
        (s) =>
          ts.isExpressionStatement(s) &&
          ts.isStringLiteral(s.expression) &&
          s.expression.text === "use client",
      ),
    )
    .map(([file]) => file);

  const serverActions = new Set();

  for (const [file, sf] of parsed) {
    const first = sf.statements[0];

    if (
      /^src\/app\/(?:.*\/)?actions\.ts$/.test(file) &&
      first &&
      ts.isExpressionStatement(first) &&
      ts.isStringLiteral(first.expression) &&
      first.expression.text === "use server"
    ) {
      serverActions.add(file);
    }
  }

  for (const client of clients) {
    const visited = new Set();

    const traverse = (file) => {
      if (visited.has(file)) {
        return;
      }

      visited.add(file);
      for (const edge of edges.filter((e) => e.file === file)) {
        if (
          /^src\/(modules|infrastructure|generated)\//.test(edge.target) ||
          /^(server-only|@prisma\/client)(\/|$)/.test(edge.target) ||
          vendor.test(edge.target) ||
          isBuiltin(edge.target)
        ) {
          add(
            "ARC-004",
            edge.file,
            edge.node,
            {
              kind: "browser",
              client,
              target: edge.target,
              imported: edge.imported,
              local: edge.local,
              typeOnly: edge.typeOnly,
              syntax: edge.syntax,
            },
            "Keep server dependencies out of the client graph, including transitive local helpers.",
          );
        } else if (!edge.typeOnly && parsed.has(edge.target) && !serverActions.has(edge.target)) {
          // Next replaces links to route action modules with server references in the browser graph.
          traverse(edge.target);
        }
      }
    };

    traverse(client);
  }
}
