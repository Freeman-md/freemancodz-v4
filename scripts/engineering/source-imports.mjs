import ts from "typescript";
import { checkProcessEnvironment, processNamesIn } from "./environment-rules.mjs";
import { resolveLocal } from "./source-ast.mjs";

export function collectSourceImports(files, parsed, add) {
  const edges = [];

  for (const [file, sf] of parsed) {
    const processNames = processNamesIn(sf);

    const edge = (node, specifier, imported, local, typeOnly, syntax) => {
      const target = resolveLocal(file, specifier, files) ?? specifier;

      edges.push({ file, target, imported, local, typeOnly, syntax, node });
    };

    const visit = (node) => {
      if (ts.isImportDeclaration(node)) {
        const clause = node.importClause;

        if (!clause) {
          edge(node, node.moduleSpecifier.text, "<side-effect>", "<side-effect>", false, "import");
        } else {
          if (clause.name) {
            edge(
              node,
              node.moduleSpecifier.text,
              "default",
              clause.name.text,
              clause.isTypeOnly,
              "import",
            );
          }

          const bindings = clause.namedBindings;

          if (bindings && ts.isNamespaceImport(bindings)) {
            edge(
              node,
              node.moduleSpecifier.text,
              "*",
              bindings.name.text,
              clause.isTypeOnly,
              "import",
            );
          } else if (bindings) {
            if (bindings.elements.length === 0) {
              edge(
                node,
                node.moduleSpecifier.text,
                "<side-effect>",
                "<side-effect>",
                clause.isTypeOnly,
                "import",
              );
            }

            for (const binding of bindings.elements) {
              edge(
                node,
                node.moduleSpecifier.text,
                binding.propertyName?.text ?? binding.name.text,
                binding.name.text,
                clause.isTypeOnly || binding.isTypeOnly,
                "import",
              );
            }
          }
        }
      } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
        if (node.exportClause && ts.isNamedExports(node.exportClause)) {
          if (node.exportClause.elements.length === 0) {
            edge(
              node,
              node.moduleSpecifier.text,
              "<side-effect>",
              "<side-effect>",
              node.isTypeOnly,
              "export",
            );
          }

          for (const binding of node.exportClause.elements) {
            edge(
              node,
              node.moduleSpecifier.text,
              binding.propertyName?.text ?? binding.name.text,
              binding.name.text,
              node.isTypeOnly || binding.isTypeOnly,
              "export",
            );
          }
        } else {
          edge(
            node,
            node.moduleSpecifier.text,
            "*",
            node.exportClause?.name?.text ?? "*",
            node.isTypeOnly,
            "export",
          );
        }
      } else if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument) &&
        ts.isStringLiteralLike(node.argument.literal)
      ) {
        edge(node, node.argument.literal.text, "*", "<type-query>", true, "type-query");
      } else if (ts.isImportEqualsDeclaration(node)) {
        throw new Error(`SCAN: unsupported import-equals declaration in ${file}`);
      } else if (
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          node.expression.getText(sf) === "require")
      ) {
        if (node.arguments.length !== 1 || !ts.isStringLiteralLike(node.arguments[0])) {
          throw new Error(`SCAN: computed import/require is unsupported in ${file}`);
        }

        edge(node, node.arguments[0].text, "*", "<dynamic>", false, "dynamic");
      }

      checkProcessEnvironment(file, sf, node, processNames, add);

      ts.forEachChild(node, visit);
    };

    visit(sf);
  }

  return edges;
}
