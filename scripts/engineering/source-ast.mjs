import path from "node:path";
import ts from "typescript";

export function owner(node) {
  let variable;

  for (let current = node; current; current = current.parent) {
    if ((ts.isFunctionDeclaration(current) || ts.isMethodDeclaration(current)) && current.name) {
      return current.name.getText();
    }

    if (!variable && ts.isVariableDeclaration(current) && current.name) {
      variable = current.name.getText();
    }
  }

  return variable ?? "<module>";
}

export function property(node) {
  if (ts.isPropertyAccessExpression(node)) {
    return node.name.text;
  }

  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
    return node.argumentExpression.text;
  }

  return null;
}

export function isProcessEnv(node, processNames) {
  return (
    property(node) === "env" &&
    ((ts.isIdentifier(node.expression) && processNames.has(node.expression.text)) ||
      (property(node.expression) === "process" &&
        node.expression.expression?.getText() === "globalThis"))
  );
}

export function resolveLocal(from, specifier, files) {
  if (
    specifier.startsWith("#") ||
    path.posix.isAbsolute(specifier) ||
    /^(file|data|https?):/.test(specifier)
  ) {
    throw new Error(`SCAN: unsupported import resolution in ${from}: ${specifier}`);
  }

  if (!specifier.startsWith("@/") && !specifier.startsWith(".")) {
    return null;
  }

  const base = specifier.startsWith("@/")
    ? `src/${specifier.slice(2)}`
    : path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier));

  const choices = [
    base,
    ...[
      ".ts",
      ".tsx",
      ".mts",
      ".cts",
      ".js",
      ".mjs",
      ".cjs",
      "/index.ts",
      "/index.tsx",
      "/index.mts",
      "/index.cts",
      "/index.js",
    ].map((suffix) => base + suffix),
  ];

  if (/\.[cm]js$/.test(base)) {
    choices.push(base.replace(/js$/, "ts"));
  }

  if (/\.[cm]?js$/.test(base)) {
    choices.push(base.replace(/\.[cm]?js$/, ".ts"), base.replace(/\.[cm]?js$/, ".tsx"));
  }

  const match = choices.find((candidate) => files.has(candidate));

  if (match) {
    return match;
  }

  // Generated Prisma and non-code assets are terminal graph nodes, not source exemptions.
  if (base.startsWith("src/generated/") || /\.(css|scss|svg|png|jpe?g|webp|woff2?)$/.test(base)) {
    return base;
  }

  throw new Error(`SCAN: unresolved local import in ${from}: ${specifier}`);
}

export function sourceComments(sf) {
  // Leaf tokens include JSX/template raw text. Only the gaps can contain real trivia.
  const tokens = [];

  const collect = (node) => {
    const children = node.getChildren(sf);

    if (children.length) {
      children.forEach(collect);
    } else if (node.kind !== ts.SyntaxKind.EndOfFileToken) {
      tokens.push({ start: ts.isJsxText(node) ? node.pos : node.getStart(sf), end: node.end });
    }
  };

  collect(sf);
  tokens.sort((a, b) => a.start - b.start);
  const comments = [];

  let cursor = 0;

  for (const token of [...tokens, { start: sf.end, end: sf.end }]) {
    if (token.start > cursor) {
      const scanner = ts.createScanner(
        ts.ScriptTarget.Latest,
        false,
        ts.LanguageVariant.Standard,
        sf.text.slice(cursor, token.start),
      );

      for (
        let kind = scanner.scan();
        kind !== ts.SyntaxKind.EndOfFileToken;
        kind = scanner.scan()
      ) {
        if (
          [ts.SyntaxKind.SingleLineCommentTrivia, ts.SyntaxKind.MultiLineCommentTrivia].includes(
            kind,
          )
        ) {
          comments.push({ pos: cursor + scanner.getTokenPos(), text: scanner.getTokenText() });
        }
      }
    }

    cursor = Math.max(cursor, token.end);
  }

  return comments;
}
