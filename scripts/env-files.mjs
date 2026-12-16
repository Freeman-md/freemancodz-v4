import {
  appendFileSync,
  closeSync,
  constants,
  fstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmdirSync,
} from "node:fs";
import { basename, resolve } from "node:path";
import { parse } from "dotenv";

const example = ".env.example";

const runtimeProfiles = ["local", "preview", "production"];

const defaultFiles = {
  local: ".env",
  "local-seed": ".env",
  preview: ".env.preview.local",
  production: ".env.production.local",
  "production-ops": ".env.production.local",
};

const profiles = Object.keys(defaultFiles);

const aliases = new Map([
  ["development", "local"],
  ["dev", "local"],
  ["preview-assessment", "preview"],
  ["prod", "production"],
]);

class EnvFileError extends Error {}

function readRequirements(profile) {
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

function check(values, requirements) {
  const missing = [];

  const empty = [];

  const optionalMissing = [];

  const optionalEmpty = [];

  for (const [name, requirement] of requirements) {
    const present = Object.hasOwn(values, name);

    if (present && values[name].trim()) {
      continue;
    }

    if (requirement === "optional") {
      (present ? optionalEmpty : optionalMissing).push(name);
    } else {
      (present ? empty : missing).push(name);
    }
  }

  console.log(`Missing required variables: ${missing.join(", ") || "none"}`);
  console.log(`Empty required variables: ${empty.join(", ") || "none"}`);
  if (optionalMissing.length) {
    console.log(`Missing optional variables: ${optionalMissing.join(", ")}`);
  }

  if (optionalEmpty.length) {
    console.log(`Empty optional variables: ${optionalEmpty.join(", ")}`);
  }

  return !missing.length && !empty.length;
}

function appendMissing(fd, contents, values, requirements) {
  const missing = requirements.map(([name]) => name).filter((name) => !Object.hasOwn(values, name));

  if (!missing.length) {
    console.log("All applicable entries already exist.");

    return true;
  }

  const newline = contents.includes("\r\n") ? "\r\n" : "\n";

  const separator = contents && !contents.endsWith("\n") ? newline : "";

  const addition = separator + missing.map((name) => `${name}=""${newline}`).join("");

  const updated = parse(contents + addition);

  if (
    Object.entries(values).some(([name, value]) => updated[name] !== value) ||
    missing.some((name) => updated[name] !== "")
  ) {
    throw new EnvFileError("Unable to append without changing how the existing file is parsed.");
  }

  appendFileSync(fd, addition, "utf8");
  console.log(`Added blank entries: ${missing.join(", ")}`);

  return true;
}

function processFile(file, command, requirements) {
  const sync = command === "sync";

  const flags = sync
    ? constants.O_RDWR | constants.O_APPEND | constants.O_CREAT
    : constants.O_RDONLY;

  const lock = `${file}.sync-lock.local`;

  if (sync) {
    mkdirSync(lock, { mode: 0o700 });
  }

  try {
    const fd = openSync(file, flags | constants.O_NOFOLLOW | constants.O_NONBLOCK, 0o600);

    try {
      const info = fstatSync(fd);

      if (!info.isFile() || (sync && info.nlink !== 1)) {
        throw new EnvFileError(
          "Select a regular environment file that is not linked to another file.",
        );
      }

      const contents = readFileSync(fd, "utf8");

      const values = parse(contents);

      return sync ? appendMissing(fd, contents, values, requirements) : check(values, requirements);
    } finally {
      closeSync(fd);
    }
  } finally {
    if (sync) {
      rmdirSync(lock);
    }
  }
}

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
