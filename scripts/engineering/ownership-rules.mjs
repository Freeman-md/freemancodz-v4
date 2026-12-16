import { checkEnvironmentImport } from "./environment-rules.mjs";
import { publicInertErrorCheck } from "./inert-errors.mjs";

const composition = "src/modules/composition.ts";

export const vendor =
  /^(openai|googleapis|resend|pg|@supabase\/supabase-js|@prisma\/adapter-pg)(\/|$)/;

function moduleImplementation(target) {
  if (!target.startsWith("src/modules/")) {
    return false;
  }

  const ownedPath = target.split("/").slice(3).join("/");

  return (
    /(?:^|\/)(?:repositories|services|providers|factories|repository|service|runner|factory)\//.test(
      ownedPath,
    ) ||
    /(?:^|\/)(?:[^/]+\.)?(?:repository|service|runner|composition|factory)\.[cm]?[jt]sx?$/.test(
      ownedPath,
    )
  );
}

export function checkOwnership(edges, parsed, add) {
  const permittedError = publicInertErrorCheck(edges, parsed);

  const capability = (file) =>
    file.startsWith("src/modules/") && file !== composition ? file.split("/")[2] : null;

  const publicTypes = /^src\/modules\/[^/]+\/(?:index|public-types)\.[cm]?[jt]s$/;

  const barrelImplementations = new Map();

  for (const edge of edges) {
    if (
      /^src\/modules\/[^/]+\/index\.ts$/.test(edge.file) &&
      edge.syntax === "export" &&
      !edge.typeOnly &&
      moduleImplementation(edge.target)
    ) {
      const bindings = barrelImplementations.get(edge.file) ?? new Set();

      bindings.add(edge.local);
      barrelImplementations.set(edge.file, bindings);
    }
  }

  for (const edge of edges) {
    const { file, target, typeOnly } = edge;

    const barrelBindings = barrelImplementations.get(target);

    let rule;

    if (
      (capability(file) && (target.startsWith("src/app/") || target === composition)) ||
      (file.startsWith("src/infrastructure/") &&
        (target.startsWith("src/app/") || (!typeOnly && target.startsWith("src/modules/")))) ||
      (target === composition && !/^(src\/app|src\/entrypoints)\//.test(file))
    ) {
      rule = "ARC-003";
    } else if (
      !typeOnly &&
      capability(file) &&
      (target.startsWith("src/infrastructure/") || vendor.test(target)) &&
      !permittedError(edge)
    ) {
      rule = "ARC-006";
    } else if (
      capability(file) &&
      capability(target) &&
      capability(file) !== capability(target) &&
      (typeOnly
        ? !publicTypes.test(target) || ["*", "default", "<side-effect>"].includes(edge.imported)
        : !permittedError(edge))
    ) {
      rule = "ARC-007";
    } else if (
      !typeOnly &&
      /^(src\/app|src\/entrypoints)\//.test(file) &&
      (vendor.test(target) ||
        target.startsWith("src/generated/") ||
        /^src\/infrastructure\/(?:database\/prisma|[^/]+\/clients?)(?:\.|\/)/.test(target) ||
        moduleImplementation(target) ||
        (barrelBindings &&
          (edge.imported === "*" || barrelBindings.has("*") || barrelBindings.has(edge.imported))))
    ) {
      rule = "ARC-002";
    }

    const serviceRoute = /^src\/app\/(?:services|workflows\/study-abroad)\//.test(file);

    const frameOwner =
      file === "src/app/services/layout.tsx" ||
      file === "src/app/workflows/study-abroad/layout.tsx";

    if (
      serviceRoute &&
      (target.startsWith("src/app/_portfolio/") ||
        (!frameOwner && /^src\/app\/_components\/layout\/(?:SiteLayout|Navbar)\.tsx$/.test(target)))
    ) {
      rule = "ADR-0007";
    }

    if (rule) {
      add(
        rule,
        file,
        edge.node,
        {
          kind: "import",
          target,
          imported: edge.imported,
          local: edge.local,
          typeOnly,
          syntax: edge.syntax,
        },
        "Use the owning public type/injected operation or composition; no private client/helper imports.",
      );
    }

    checkEnvironmentImport(edge, parsed, add);
  }
}
