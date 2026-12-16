import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";

import { prepareFixtureDatabase, startFixtureDatabase } from "./disposable-postgres-database";
import { fixtureProcess, type FixtureProcess } from "./disposable-test-process";

export { requirePassingTap } from "./disposable-test-process";

export const POSTGRES_IMAGE =
  "pgvector/pgvector:0.8.1-pg15@sha256:94aee7e88f98125114657cab98e28c5dfa8dd517a6bf83fd98b503439f1e3de6";

export function systemEnvironment(): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR,
    LANG: "C.UTF-8",
    NODE_ENV: "development",
  };
}

export type DisposableFixture = {
  environment: NodeJS.ProcessEnv;
  redact: (text: string) => string;
  prepare: () => Promise<number>;
  run: FixtureProcess;
};

export async function withDisposablePostgres<T>(
  runWithFixture: (fixture: DisposableFixture) => Promise<T>,
) {
  const id = `freemancodz_fixture_${randomBytes(12).toString("hex")}`;

  const password = randomBytes(24).toString("hex");

  const socket =
    process.platform === "darwin"
      ? join(homedir(), ".docker/run/docker.sock")
      : "/var/run/docker.sock";

  const dockerEnvironment = {
    ...systemEnvironment(),
    POSTGRES_USER: "fixture_admin",
    POSTGRES_PASSWORD: password,
    POSTGRES_DB: id,
  };

  const redact = (text: string) =>
    text
      .replaceAll(password, "[fixture credential redacted]")
      .replace(/postgres(?:ql)?:\/\/[^\s'"<>]+/gi, "[database URL redacted]");

  const docker = (args: string[]) => {
    try {
      return execFileSync("docker", ["--host", `unix://${socket}`, ...args], {
        env: dockerEnvironment,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }).trim();
    } catch {
      throw new Error(
        "Local Docker fixture command failed; no credential-bearing command output is exposed.",
      );
    }
  };

  let created = false;

  let removed = false;

  let volumeName: string | undefined;

  const cleanup = () => {
    if (created && !removed) {
      if (
        docker(["inspect", "--format", '{{index .Config.Labels "freemancodz.fixture"}}', id]) !== id
      ) {
        throw new Error("Refusing cleanup of a container without the matching fixture identity.");
      }

      docker(["rm", "-fv", id]);
      if (
        docker(["ps", "-aq", "--filter", `name=^/${id}$`]) ||
        (volumeName && docker(["volume", "ls", "-q", "--filter", `name=^${volumeName}$`]))
      ) {
        throw new Error("Fixture cleanup could not be verified.");
      }

      removed = true;
      console.log("Disposable PostgreSQL container and its fresh anonymous volume removed.");
    }
  };

  const interrupt = () => {
    try {
      cleanup();
    } finally {
      process.exit(130);
    }
  };

  process.once("SIGINT", interrupt);
  process.once("SIGTERM", interrupt);
  try {
    docker([
      "run",
      "--detach",
      "--name",
      id,
      "--label",
      `freemancodz.fixture=${id}`,
      "--pull",
      "never",
      "--publish",
      "127.0.0.1::5432",
      "--env",
      "POSTGRES_USER",
      "--env",
      "POSTGRES_PASSWORD",
      "--env",
      "POSTGRES_DB",
      POSTGRES_IMAGE,
      "-c",
      `freemancodz.fixture_id=${id}`,
    ]);
    created = true;
    const { ports, mounts, binds, label } = JSON.parse(
      docker([
        "inspect",
        "--format",
        '{"ports":{{json .NetworkSettings.Ports}},"mounts":{{json .Mounts}},"binds":{{json .HostConfig.Binds}},"label":{{json (index .Config.Labels "freemancodz.fixture")}}}',
        id,
      ]),
    ) as {
      ports: Record<string, { HostIp: string; HostPort: string }[]>;
      mounts: { Type: string; Name: string; Destination: string }[];
      binds: unknown;
      label: string;
    };

    const binding = ports["5432/tcp"];

    if (
      label !== id ||
      binds !== null ||
      binding?.length !== 1 ||
      binding[0].HostIp !== "127.0.0.1" ||
      Number(binding[0].HostPort) < 1024 ||
      binding[0].HostPort === "5432" ||
      mounts.length !== 1 ||
      mounts[0].Type !== "volume" ||
      !/^[a-f0-9]{64}$/.test(mounts[0].Name) ||
      mounts[0].Destination !== "/var/lib/postgresql/data"
    ) {
      throw new Error("Fixture isolation validation failed before database access.");
    }

    volumeName = mounts[0].Name;
    const port = binding[0].HostPort;

    const connection = `postgresql://fixture_admin:${password}@127.0.0.1:${port}/${id}`;

    await startFixtureDatabase(connection, id);

    const environment: NodeJS.ProcessEnv = {
      ...systemEnvironment(),
      NODE_ENV: "development",
      DATABASE_URL: connection,
      PORTFOLIO_TEST_DATABASE_URL: connection,
      FREEMANCODZ_FIXTURE_ID: id,
      FREEMANCODZ_FIXTURE_PORT: port,
      FREEMANCODZ_FIXTURE_PASSWORD: password,
      NEXT_TELEMETRY_DISABLED: "1",
    };

    console.log(
      "Disposable PostgreSQL 15 ready: loopback publication, fresh anonymous volume, no host binds, three NOLOGIN roles, server identity verified.",
    );

    return await runWithFixture({
      environment,
      redact,
      prepare: () => prepareFixtureDatabase(connection),
      run: fixtureProcess(environment, redact),
    });
  } catch (error) {
    throw new Error(redact(error instanceof Error ? error.message : "Disposable fixture failed."));
  } finally {
    process.removeListener("SIGINT", interrupt);
    process.removeListener("SIGTERM", interrupt);
    cleanup();
  }
}
