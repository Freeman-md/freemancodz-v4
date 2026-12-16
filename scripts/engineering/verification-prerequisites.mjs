import { access } from "node:fs/promises";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import { expectedImage, runProcess } from "./verification-evidence.mjs";

export async function verifyPrerequisites(root, kind) {
  const require = createRequire(import.meta.url);

  const semver = require("next/dist/compiled/semver");

  if (!semver.satisfies(process.version, ">=22.13.0 <23")) {
    throw new Error("Repository README requires Node 22.13 or newer in the 22.x series.");
  }

  for (const name of ["next", "prisma", "tsx", "typescript", "eslint", "prettier", "pg"]) {
    const pkg = require(`${name}/package.json`);

    if (pkg.engines?.node && !semver.satisfies(process.version, pkg.engines.node)) {
      throw new Error(`Node does not satisfy installed ${name} runtime requirements.`);
    }
  }

  const socket =
    process.platform === "darwin"
      ? join(homedir(), ".docker/run/docker.sock")
      : "/var/run/docker.sock";

  for (const command of [
    ["info", "--format", "{{.ServerVersion}}"],
    ["image", "inspect", "--format", "{{.Id}}", expectedImage],
  ]) {
    let result;

    try {
      result = await runProcess("docker", ["--host", `unix://${socket}`, ...command]);
    } catch {
      throw new Error(
        "Local Docker executable is unavailable; required database checks are BLOCKED.",
      );
    }

    if (result.code !== 0) {
      throw Object.assign(
        new Error(
          "Local Docker or the pinned PostgreSQL image is unavailable; required database checks are BLOCKED.",
        ),
        { exitCode: result.code },
      );
    }
  }

  if (kind === "acceptance") {
    await access(join(root, "src/generated/prisma/client.ts"));
  }

  return { code: 0 };
}
