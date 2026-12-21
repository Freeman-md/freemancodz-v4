import "server-only";
import { Client } from "pg";

const portfolioEnvironmentFiles = {
  development: ".env",
  preview: ".env.preview.local",
  production: ".env.production.local",
} as const;

export type PortfolioEnvironment = keyof typeof portfolioEnvironmentFiles;

export class PortfolioTargetError extends Error {}

const supportedOptions = new Set([
  "sslmode",
  "sslaccept",
  "connect_timeout",
  "pgbouncer",
  "schema",
]);

function databaseIdentity(connection: string | undefined) {
  try {
    if (!connection || /\s|%(?![a-f0-9]{2})/i.test(connection)) {
      throw new Error();
    }

    const url = new URL(connection);

    const user = url.username;

    const database = url.pathname.slice(1);

    const hostname = url.hostname.toLowerCase();

    const options = [...url.searchParams.keys()];

    if (
      !["postgres:", "postgresql:"].includes(url.protocol) ||
      !/^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])$/i.test(hostname) ||
      !url.port ||
      Number(url.port) === 0 ||
      !/^[a-zA-Z0-9_.-]+$/.test(user) ||
      !/^[a-zA-Z0-9_.-]+$/.test(database) ||
      url.hash ||
      options.some((key) => !supportedOptions.has(key)) ||
      new Set(options).size !== options.length ||
      (url.searchParams.has("schema") && url.searchParams.get("schema") !== "public")
    ) {
      throw new Error();
    }

    // Validate the same canonical URL the seed driver and migration CLI will receive.
    const driver = new Client({ connectionString: url.href });

    if (
      driver.host.toLowerCase() !== hostname ||
      driver.port !== Number(url.port) ||
      driver.user !== user ||
      driver.database !== database
    ) {
      throw new Error();
    }

    return { address: `${hostname}:${url.port}/${database}`, user, connection: url.href };
  } catch {
    throw new PortfolioTargetError(
      "Missing or ambiguous portfolio DATABASE_URL. Include the database port explicitly, use unescaped host, user and database names, and percent-encode the password.",
    );
  }
}

export function verifyPortfolioTarget(
  environment: PortfolioEnvironment,
  configuration: Record<string, string | undefined>,
  inherited: Record<string, string | undefined>,
) {
  const target = databaseIdentity(configuration.DATABASE_URL);

  const failedChecks = Object.entries({
    PORTFOLIO_SEED_ENVIRONMENT: configuration.PORTFOLIO_SEED_ENVIRONMENT === environment,
    PORTFOLIO_SEED_DATABASE: configuration.PORTFOLIO_SEED_DATABASE === target.address,
    PORTFOLIO_SEED_USER: configuration.PORTFOLIO_SEED_USER === target.user,
    PGOPTIONS: !inherited.PGOPTIONS && !configuration.PGOPTIONS,
  })
    .filter(([, matches]) => !matches)
    .map(([name]) => name);

  if (failedChecks.length) {
    throw new PortfolioTargetError(
      `The configured database does not match the expected ${environment} portfolio target. Check ${failedChecks.join(", ")}.`,
    );
  }

  if (inherited.DATABASE_URL !== undefined) {
    const inheritedTarget = databaseIdentity(inherited.DATABASE_URL);

    if (inheritedTarget.address !== target.address || inheritedTarget.user !== target.user) {
      throw new PortfolioTargetError(
        "Inherited DATABASE_URL points to a different portfolio target.",
      );
    }
  }

  return { connection: target.connection, label: environment };
}

export function getProductionPortfolioTargetFromEnvironment() {
  return verifyPortfolioTarget("production", process.env, process.env);
}

export async function loadPortfolioTarget(environment: PortfolioEnvironment) {
  const { config } = await import("dotenv");

  const path = portfolioEnvironmentFiles[environment];

  const configuration: Record<string, string> = {};

  const result = config({ path, processEnv: configuration, quiet: true });

  if (result.error) {
    throw new PortfolioTargetError(
      `Could not load the ${environment} portfolio database configuration from ${path}.`,
    );
  }

  return verifyPortfolioTarget(environment, configuration, process.env);
}
