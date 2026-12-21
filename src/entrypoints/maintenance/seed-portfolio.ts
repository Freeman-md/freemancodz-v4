import { readFile } from "node:fs/promises";
import {
  loadPortfolioTarget,
  PortfolioTargetError,
} from "@/infrastructure/config/portfolio-database";
import { createPortfolioSeedSession } from "@/modules/composition";
import { PortfolioSeedError } from "@/modules/portfolio";

async function run(args: string[]) {
  if (
    new Set(args).size !== args.length ||
    args.some((arg) => !["--preview", "--production", "--apply"].includes(arg)) ||
    (args.includes("--preview") && args.includes("--production"))
  ) {
    throw new PortfolioSeedError(
      "Use at most one of --preview or --production, with optional --apply.",
    );
  }

  const target = await loadPortfolioTarget(
    args.includes("--preview")
      ? "preview"
      : args.includes("--production")
        ? "production"
        : "development",
  );

  const apply = args.includes("--apply");

  const inputs = {
    profile: "profile",
    projects: "projects",
    caseStudies: "project-case-studies",
    experience: "experience",
    services: "services",
  };

  const entries = await Promise.all(
    Object.entries(inputs).map(async ([key, file]) => {
      try {
        const input: unknown = JSON.parse(await readFile(`prisma/seed-data/${file}.json`, "utf8"));

        return [key, input];
      } catch {
        throw new PortfolioSeedError(`Could not read valid JSON from ${file}.json.`);
      }
    }),
  );

  const session = createPortfolioSeedSession(target.connection);

  try {
    console.info(`Portfolio seed target: ${target.label} (${apply ? "apply" : "preview"})`);
    const changes = await session.service.run(Object.fromEntries(entries), apply);

    for (const { record, key, change } of changes) {
      console.info(`${change} ${record} ${key}`);
    }

    const totals = { insert: 0, update: 0, skip: 0 };

    for (const { change } of changes) {
      totals[change] += 1;
    }

    console.info(`Inserts: ${totals.insert}; updates: ${totals.update}; skips: ${totals.skip}.`);
  } finally {
    await session.disconnect();
  }
}

function seedFailureMessage(error: unknown) {
  if (error instanceof PortfolioTargetError || error instanceof PortfolioSeedError) {
    return error.message;
  }

  const code = error instanceof Error && "code" in error ? error.code : undefined;

  switch (code) {
    case "P1000":
      return "The portfolio database rejected the credentials. Check the PostgreSQL username and password in DATABASE_URL.";
    case "P1001":
    case "P1008":
    case "P1017":
      return "The portfolio database connection failed. Check the reachability of the selected database endpoint.";
    case "P1010":
      return "The portfolio database role was denied access. Check the permissions of the configured PostgreSQL user.";
    case "P1011":
      return "The portfolio database TLS connection failed. Check the certificate trust and TLS settings.";
    case "P2021":
    case "P2022":
      return "The portfolio database schema is incomplete. Check which Prisma migrations are applied.";
    default:
      return "The portfolio seed failed. Check database access, migrations and concurrent writes.";
  }
}

run(process.argv.slice(2)).catch((error: unknown) => {
  console.error(seedFailureMessage(error));
  process.exitCode = 1;
});
