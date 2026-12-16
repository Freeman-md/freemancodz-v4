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
import { parse } from "dotenv";
import { EnvFileError } from "./env-profiles.mjs";

export function check(values, requirements) {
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

export function processFile(file, command, requirements) {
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
