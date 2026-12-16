import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../scripts/env-files.mjs", import.meta.url));

const example = new URL("../../.env.example", import.meta.url);

function fixture(t, contents) {
  const root = mkdtempSync(join(tmpdir(), "freemancodz-env-test-"));

  t.after(() => rmSync(root, { recursive: true }));
  writeFileSync(join(root, ".env.example"), contents);

  return {
    path(name) {
      return join(root, name);
    },
    run(...args) {
      const result = spawnSync(process.execPath, [script, ...args], {
        cwd: root,
        env: { DATABASE_URL: "fixture-inherited-url" },
        encoding: "utf8",
      });

      const output = result.stdout + result.stderr;

      assert.ifError(result.error);
      assert.doesNotMatch(output, /fixture-private|fixture-inherited|fictional-example-value/);

      return { status: result.status, output };
    },
  };
}

test("check reports required and optional names without reading inherited values or modifying the file", (t) => {
  const env = fixture(
    t,
    [
      "DATABASE_URL= # @env required=local",
      "REQUIRED_EMPTY= # @env required=local",
      "OPTIONAL_MISSING=",
      "OPTIONAL_EMPTY=",
      "ALREADY_SET=",
      "PREVIEW_ONLY= # @env required=preview",
    ].join("\n"),
  );

  const contents =
    'REQUIRED_EMPTY="   "\nOPTIONAL_EMPTY= # fill later\nALREADY_SET="fixture-private"\n';

  writeFileSync(env.path(".env"), contents);

  const result = env.run("check", "local", ".env");

  assert.equal(result.status, 1);
  assert.match(result.output, /Missing required variables: DATABASE_URL\n/);
  assert.match(result.output, /Empty required variables: REQUIRED_EMPTY\n/);
  assert.match(result.output, /Missing optional variables: OPTIONAL_MISSING\n/);
  assert.match(result.output, /Empty optional variables: OPTIONAL_EMPTY\n/);
  assert.doesNotMatch(result.output, /PREVIEW_ONLY/);
  assert.equal(readFileSync(env.path(".env"), "utf8"), contents);
});

test("sync preserves bytes and existing blanks, adds new names, and can initialise multiple selected files", (t) => {
  const env = fixture(
    t,
    [
      "DATABASE_URL= # @env required=local",
      "EXISTING_EMPTY= # @env required=local",
      "NEW_VARIABLE=fictional-example-value",
      "PREVIEW_ONLY= # @env required=preview",
    ].join("\n"),
  );

  const contents =
    'export DATABASE_URL="fixture-private#hash"\r\nEXISTING_EMPTY=\r\n# owner comment';

  writeFileSync(env.path(".env"), contents);

  const sync = env.run("sync", "local", ".env", ".env.development.local");

  assert.equal(sync.status, 0);
  assert.match(sync.output, /Added blank entries: NEW_VARIABLE\n/);
  assert.equal(readFileSync(env.path(".env"), "utf8"), contents + '\r\nNEW_VARIABLE=""\r\n');
  assert.equal(
    readFileSync(env.path(".env.development.local"), "utf8"),
    'DATABASE_URL=""\nEXISTING_EMPTY=""\nNEW_VARIABLE=""\n',
  );
  assert.equal(statSync(env.path(".env.development.local")).mode & 0o777, 0o600);
  assert.equal(env.run("sync", "local", ".env").status, 0);
  assert.equal(readFileSync(env.path(".env"), "utf8"), contents + '\r\nNEW_VARIABLE=""\r\n');
});

test("current template requires booking settings for Preview and Production runtime", (t) => {
  const env = fixture(t, readFileSync(example, "utf8"));

  for (const [profile, file] of [
    ["preview", ".env.preview.local"],
    ["production", ".env.hosted.local"],
    ["production-ops", ".env.production.local"],
  ]) {
    assert.equal(env.run("sync", profile, file).status, 0);

    const result = env.run("check", profile, file);

    assert.equal(result.status, 1);
    assert.match(result.output, /Missing required variables: none/);
    assert.match(result.output, /Empty required variables: DATABASE_URL/);
    if (profile !== "production-ops") {
      assert.match(
        result.output,
        /Empty required variables: .*GOOGLE_CALENDAR_ID.*STRIPE_SECRET_KEY/,
      );
    }
  }

  const preview = readFileSync(env.path(".env.preview.local"), "utf8");

  const production = readFileSync(env.path(".env.hosted.local"), "utf8");

  const maintenance = readFileSync(env.path(".env.production.local"), "utf8");

  assert.match(preview, /GOOGLE_CALENDAR_ID=""/);
  assert.match(preview, /STRIPE_SECRET_KEY=""/);
  assert.match(production, /STRIPE_SECRET_KEY=""/);
  assert.match(production, /GOOGLE_CALENDAR_ID=""/);
  assert.match(maintenance, /PORTFOLIO_SEED_USER=""/);
  assert.doesNotMatch(maintenance, /STRIPE|GOOGLE|NEXT_PUBLIC/);
});

test("a complete file passes, and checking a missing file leaves it absent", (t) => {
  const env = fixture(t, "DATABASE_URL= # @env required=local\nOPTIONAL=\n");

  assert.equal(env.run("check", "local", ".env").status, 1);
  assert.equal(existsSync(env.path(".env")), false);
  writeFileSync(env.path(".env"), "DATABASE_URL=fixture-private\n");
  assert.equal(env.run("check", "local", ".env").status, 0);
});

test("checks choose a file from the profile and check local and production by default", (t) => {
  const env = fixture(t, readFileSync(example, "utf8"));

  writeFileSync(env.path(".env"), "DATABASE_URL=fixture-private\n");
  writeFileSync(env.path(".env.production.local"), "DATABASE_URL=fixture-private\n");

  const local = env.run("check", "development");

  const production = env.run("check", "prod");

  const both = env.run("check");

  assert.equal(local.status, 0);
  assert.match(local.output, /\.env" \(local\)/);
  assert.equal(production.status, 1);
  assert.match(production.output, /\.env\.production\.local" \(production\)/);
  assert.match(production.output, /Missing required variables: .*STRIPE_SECRET_KEY/);
  assert.equal(both.status, 1);
  assert.match(both.output, /\(local\)[\s\S]*\(production\)/);
  assert.equal(env.run("check", "production", ".env").status, 2);
  assert.equal(env.run("sync", "preview").status, 0);
  assert.match(readFileSync(env.path(".env.preview.local"), "utf8"), /GOOGLE_CALENDAR_ID=""/);
});

test("sync refuses a locked file, a symlink, or the example itself", (t) => {
  const contents = "DATABASE_URL= # @env required=local\n";

  const env = fixture(t, contents);

  writeFileSync(env.path(".env"), "EXISTING=fixture-private\n");
  mkdirSync(env.path(".env.sync-lock.local"));
  symlinkSync(env.path(".env"), env.path(".env.local"));

  assert.equal(env.run("sync", "local", ".env").status, 2);
  assert.equal(env.run("sync", "local", ".env.local").status, 2);
  assert.equal(env.run("sync", "local", ".env.example").status, 2);
  assert.equal(readFileSync(env.path(".env"), "utf8"), "EXISTING=fixture-private\n");
  assert.equal(readFileSync(env.path(".env.example"), "utf8"), contents);
});

test("an invalid profile annotation fails safely before creating a selected file", (t) => {
  const env = fixture(t, "DATABASE_URL=fictional-example-value # @env required=typo\n");

  const result = env.run("sync", "local", ".env");

  assert.equal(result.status, 2);
  assert.match(result.output, /Invalid assignment or profile rule in .env.example on line 1/);
  assert.equal(existsSync(env.path(".env")), false);
});
