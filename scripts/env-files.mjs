import { basename, resolve } from "node:path";
import { check, processFile } from "./env-file-storage.mjs";
import {
  aliases,
  defaultFiles,
  EnvFileError,
  example,
  profiles,
  readRequirements,
} from "./env-profiles.mjs";

function processProfile(command, profile, paths) {
  const files = [...new Set(paths.map((path) => resolve(path)))];

  for (const file of files) {
    const name = basename(file);

    if (
      !/^\.env(?:\.[\w-]+)*$/.test(name) ||
      name.toLowerCase() === example ||
      name.endsWith(".sync-lock.local")
    ) {
      throw new EnvFileError("Select an environment file such as .env or .env.production.local.");
    }

    const standardScope = [".env", ".env.local", ".env.development.local"].includes(name)
      ? "local"
      : name === ".env.production.local"
        ? "production"
        : name === ".env.preview.local"
          ? "preview"
          : null;

    if (standardScope && profile.split("-")[0] !== standardScope) {
      throw new EnvFileError(`Use the ${standardScope} profile with ${name}.`);
    }
  }

  const requirements = readRequirements(profile);

  for (const file of files) {
    console.log(`${JSON.stringify(file)} (${profile})`);

    try {
      if (!processFile(file, command, requirements)) {
        process.exitCode = 1;
      }
    } catch (error) {
      if (command === "check" && error?.code === "ENOENT") {
        console.log("Environment file is missing.");
        check({}, requirements);
        process.exitCode = 1;
      } else {
        throw error;
      }
    }
  }
}

function main([command, requestedProfile, ...paths]) {
  if (command === "check" && requestedProfile === undefined) {
    processProfile(command, "local", [defaultFiles.local]);
    processProfile(command, "production", [defaultFiles.production]);

    return;
  }

  const profile = aliases.get(requestedProfile) ?? requestedProfile;

  if (!["sync", "check"].includes(command) || !profiles.includes(profile)) {
    throw new EnvFileError(
      `Use npm run env:check or npm run env:sync -- <profile>. Optional file paths override the default.\nProfiles: ${profiles.join(", ")}`,
    );
  }

  processProfile(command, profile, paths.length ? paths : [defaultFiles[profile]]);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  const reasons = {
    EACCES: "Permission denied for the selected path.",
    EEXIST:
      "Another sync may be running. If it was interrupted, remove its .sync-lock.local directory before retrying.",
    ELOOP: "Select the environment file directly, without a symbolic link.",
    ENOENT: "Run from the project root and select a file whose parent directory exists.",
  };

  console.error(
    error instanceof EnvFileError
      ? error.message
      : (reasons[error?.code] ?? "Could not process the selected environment file."),
  );
  process.exitCode = 2;
}
