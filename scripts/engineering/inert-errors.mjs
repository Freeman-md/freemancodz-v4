import ts from "typescript";

const errors = new Map([
  [
    "src/infrastructure/google-calendar/types.ts",
    new Set(["CalendarAvailabilityError", "CalendarEventError"]),
  ],
  ["src/modules/meeting/types.ts", new Set(["MeetingBookingError"])],
]);

export function publicInertErrorCheck(edges, parsed) {
  const runtime = (file) => edges.filter((edge) => edge.file === file && !edge.typeOnly);

  const inert = (file, seen = new Set()) => {
    if (seen.has(file)) {
      return true;
    }

    seen.add(file);
    const sf = parsed.get(file);

    if (!sf) {
      return false;
    }

    for (const edge of runtime(file)) {
      if (!errors.get(edge.target)?.has(edge.imported) || !inert(edge.target, seen)) {
        return false;
      }
    }

    return sf.statements.every((statement) => {
      if (
        ts.isInterfaceDeclaration(statement) ||
        ts.isTypeAliasDeclaration(statement) ||
        ts.isImportDeclaration(statement) ||
        ts.isExportDeclaration(statement)
      ) {
        return true;
      }

      if (
        !ts.isClassDeclaration(statement) ||
        !errors.get(file)?.has(statement.name?.text) ||
        statement.heritageClauses?.length !== 1 ||
        statement.heritageClauses[0].token !== ts.SyntaxKind.ExtendsKeyword ||
        statement.heritageClauses[0].types.length !== 1 ||
        statement.heritageClauses[0].types[0].expression.getText(sf) !== "Error"
      ) {
        return false;
      }

      if (statement.modifiers?.some((m) => m.kind !== ts.SyntaxKind.ExportKeyword)) {
        return false;
      }

      if (
        statement.members.length !== 1 ||
        !statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
      ) {
        return false;
      }

      return statement.members.every((member) => {
        if (
          !ts.isConstructorDeclaration(member) ||
          member.modifiers?.length ||
          member.body?.statements.length !== 1
        ) {
          return false;
        }

        const parameters = new Set(member.parameters.map((p) => p.name.getText(sf)));

        const safeValue = (value) =>
          ts.isStringLiteralLike(value) ||
          ts.isNumericLiteral(value) ||
          [
            ts.SyntaxKind.TrueKeyword,
            ts.SyntaxKind.FalseKeyword,
            ts.SyntaxKind.NullKeyword,
          ].includes(value.kind) ||
          (ts.isIdentifier(value) && parameters.has(value.text)) ||
          (ts.isObjectLiteralExpression(value) &&
            value.properties.every(
              (p) =>
                (ts.isShorthandPropertyAssignment(p) && parameters.has(p.name.text)) ||
                (ts.isPropertyAssignment(p) &&
                  !ts.isComputedPropertyName(p.name) &&
                  safeValue(p.initializer)),
            ));

        const boundedCode = (type) =>
          type &&
          (ts.isUnionTypeNode(type) ? type.types : [type]).every(
            (t) => ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal),
          );

        const validParameters = member.parameters.every(
          (p) =>
            ts.isIdentifier(p.name) &&
            (!p.initializer || safeValue(p.initializer)) &&
            (!p.modifiers?.length ||
              (p.modifiers.every((m) => m.kind === ts.SyntaxKind.ReadonlyKeyword) &&
                boundedCode(p.type))),
        );

        const expression = member.body.statements[0];

        return (
          validParameters &&
          member.parameters.some((p) =>
            p.modifiers?.some((m) => m.kind === ts.SyntaxKind.ReadonlyKeyword),
          ) &&
          ts.isExpressionStatement(expression) &&
          ts.isCallExpression(expression.expression) &&
          expression.expression.expression.kind === ts.SyntaxKind.SuperKeyword &&
          expression.expression.arguments.every(safeValue)
        );
      });
    });
  };

  return (edge) => errors.get(edge.target)?.has(edge.imported) && inert(edge.target);
}
