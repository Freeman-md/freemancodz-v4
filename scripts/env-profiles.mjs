import { readFileSync } from "node:fs";

export const example = ".env.example";

const runtimeProfiles = ["local", "preview", "production"];

export const defaultFiles = {
  local: ".env",
  "local-seed": ".env",
  preview: ".env.preview.local",
  production: ".env.production.local",
  "production-ops": ".env.production.local",
};

export const profiles = Object.keys(defaultFiles);

export const aliases = new Map([
  ["development", "local"],
  ["dev", "local"],
  ["preview-assessment", "preview"],
  ["prod", "production"],
]);

export class EnvFileError extends Error {}

export function readRequirements(profile) {
  const lines = readFileSync(example, "utf8").split(/\r?\n/);

  const requirements = new Map();

  for (const [index, line] of lines.entries()) {
    if (!line.trim() || line.trimStart().startsWith("#")) {
      continue;
    }

    const name = line.match(/^([A-Z][A-Z0-9_]*)=/)?.[1];

    const annotation = line.match(/\s+#\s+@env\b(.*)$/)?.[1];

    const rule = annotation
      ?.trim()
      .match(/^(?:required=([a-z,-]+)(?:\s+optional=([a-z,-]+))?|optional=([a-z,-]+))$/);

    const required = rule?.[1]?.split(",") ?? [];

    const optional =
      annotation === undefined ? runtimeProfiles : ((rule?.[2] ?? rule?.[3])?.split(",") ?? []);

    const scopes = [...required, ...optional];

    if (
      !name ||
      requirements.has(name) ||
      (annotation !== undefined && !rule) ||
      scopes.some((scope) => !profiles.includes(scope)) ||
      new Set(scopes).size !== scopes.length
    ) {
      throw new EnvFileError(
        `Invalid assignment or profile rule in ${example} on line ${index + 1}.`,
      );
    }

    requirements.set(
      name,
      required.includes(profile) ? "required" : optional.includes(profile) ? "optional" : null,
    );
  }

  const applicable = [...requirements].filter(([, requirement]) => requirement);

  if (!applicable.length) {
    throw new EnvFileError(`No variables apply to the ${profile} profile in ${example}.`);
  }

  return applicable;
}
