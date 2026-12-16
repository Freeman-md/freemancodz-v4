import ts from "typescript";
import { isProcessEnv, owner, property } from "./source-ast.mjs";

const envModule = "src/infrastructure/config/env.ts";

const targetLoader = "src/infrastructure/config/portfolio-database.ts";

export function processNamesIn(sf) {
  const processNames = new Set(["process"]);

  for (const statement of sf.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ["process", "node:process"].includes(statement.moduleSpecifier.text)
    ) {
      const clause = statement.importClause;

      if (clause?.name) {
        processNames.add(clause.name.text);
      }

      if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
        processNames.add(clause.namedBindings.name.text);
      }
    }
  }

  return processNames;
}

export function checkProcessEnvironment(file, sf, node, processNames, add) {
  if (isProcessEnv(node, processNames) && file !== envModule) {
    const parent = node.parent;

    const direct =
      (ts.isPropertyAccessExpression(parent) || ts.isElementAccessExpression(parent)) &&
      parent.expression === node;

    const name = direct ? (property(parent) ?? "<computed>") : "<object>";

    const targetLoading =
      file === targetLoader &&
      !direct &&
      ts.isCallExpression(parent) &&
      parent.expression.getText(sf) === "verifyPortfolioTarget";

    // A spread forwards inherited process context; it is not a configuration lookup.
    // Only the inspected child_process spawn options shape qualifies, not arbitrary object spread.
    const options = parent.parent?.parent;

    const spawnCall = options?.parent?.parent;

    const passthrough =
      !direct &&
      ts.isSpreadAssignment(parent) &&
      ts.isPropertyAssignment(options) &&
      options.name.getText(sf) === "env" &&
      ts.isCallExpression(spawnCall) &&
      ["spawn", "spawnSync", "execFile", "execFileSync"].includes(
        spawnCall.expression.getText(sf),
      ) &&
      sf.statements.some(
        (s) =>
          ts.isImportDeclaration(s) &&
          ["node:child_process", "child_process"].includes(s.moduleSpecifier.text) &&
          s.importClause?.namedBindings?.elements?.some(
            (b) => b.name.text === spawnCall.expression.getText(sf),
          ),
      );

    if (!targetLoading && !passthrough) {
      add(
        "ARC-009",
        file,
        node,
        { kind: "env", owner: owner(node), name },
        "Use central environment configuration; preserve verified subprocess target handling.",
      );
    }
  }
}

export function checkEnvironmentImport(edge, parsed, add) {
  const { file, target, typeOnly } = edge;

  if (
    !typeOnly &&
    ["node:process", "process"].includes(target) &&
    edge.imported === "env" &&
    file !== envModule
  ) {
    add(
      "ARC-009",
      file,
      edge.node,
      { kind: "env-import", target, imported: edge.imported, local: edge.local },
      "Read runtime configuration through the central environment module.",
    );
  }

  if (!typeOnly && /^dotenv(?:\/|$)/.test(target) && file !== targetLoader) {
    const callOwners = [];

    const inspectCalls = (node) => {
      if (
        ts.isCallExpression(node) &&
        (node.expression.getText() === edge.local ||
          (property(node.expression) === "config" &&
            node.expression.expression?.getText() === edge.local))
      ) {
        callOwners.push(owner(node));
      }

      ts.forEachChild(node, inspectCalls);
    };

    inspectCalls(parsed.get(file));
    add(
      "ARC-009",
      file,
      edge.node,
      {
        kind: "dotenv",
        callOwners,
        target,
        imported: edge.imported,
        local: edge.local,
        typeOnly,
        syntax: edge.syntax,
      },
      "Use infrastructure-owned target loading; do not load configuration in an adapter.",
    );
  }
}
