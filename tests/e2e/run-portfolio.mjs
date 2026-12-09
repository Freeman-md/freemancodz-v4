import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { requirePassingTap, withDisposablePostgres } from "../integration/disposable-postgres.ts";
import { startStudyAbroadProviders, TEST_INVITE } from "./study-abroad-providers.mjs";

async function freePort() {
  const socket = createServer();

  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;

  await new Promise((resolve, reject) =>
    socket.close((error) => (error ? reject(error) : resolve())),
  );

  return port;
}

export async function browserPrerequisites() {
  try {
    const browsers = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");

    await access(process.env.CHROMIUM_EXECUTABLE ?? browsers.chromium.executablePath());
    await access(process.env.WEBKIT_EXECUTABLE ?? browsers.webkit.executablePath());
  } catch {
    throw new Error(
      "Matching Playwright module/browser prerequisites are unavailable. Set PLAYWRIGHT_MODULE and, when needed, CHROMIUM_EXECUTABLE and WEBKIT_EXECUTABLE to the verified installed engines.",
    );
  }
}

export async function runStagedPortfolio(fixture, mode = "all") {
  const root = process.cwd();

  const temporary = await mkdtemp("/tmp/freemancodz-browser-");

  const app = join(temporary, "app");

  const counts = { tests: 0, pass: 0, fail: 0, skipped: 0, cancelled: 0 };

  let bookingProviders;

  try {
    const environment = {
      ...fixture.environment,
      NODE_ENV: "production",
      PLAYWRIGHT_MODULE: process.env.PLAYWRIGHT_MODULE ?? "playwright",
      CHROMIUM_EXECUTABLE: process.env.CHROMIUM_EXECUTABLE,
      WEBKIT_EXECUTABLE: process.env.WEBKIT_EXECUTABLE,
    };

    const command = async (label, binary, args, cwd = app, env = environment) => {
      const result = await fixture.run(binary, args, { cwd, env, timeout: 300_000 });

      process.stdout.write(result.output);
      console.log(`${label}: exit ${result.code}`);
      if (result.code !== 0) {
        throw Object.assign(new Error(`${label} failed; see redacted diagnostics above.`), {
          exitCode: result.code,
        });
      }

      return result.output;
    };

    await command(
      "Stage portfolio",
      process.execPath,
      ["tests/e2e/stage-portfolio.mjs", app],
      root,
    );
    await command("Generate portfolio", process.execPath, [
      "node_modules/prisma/build/index.js",
      "generate",
    ]);
    if (mode !== "build-only") {
      // The quality gate builds unchanged source. Browser acceptance points only the staged media configuration at an intercepted fixture URL.
      const mediaFile = join(app, "src/app/services/shopping-assistant/media.ts");

      const mediaSource = await readFile(mediaFile, "utf8");

      const mediaOrigin = /^const publicMediaOrigin: string \| null = .+;$/m;

      if (!mediaOrigin.test(mediaSource)) {
        throw new Error("Shopping Assistant fixture could not configure its staged media origin.");
      }

      await writeFile(
        mediaFile,
        mediaSource.replace(mediaOrigin, 'const publicMediaOrigin: string | null = "/videos";'),
      );

      for (const file of [
        "tests/e2e/portfolio.test.ts",
        "tests/e2e/study-abroad.test.ts",
        "tests/e2e/study-abroad-providers.mjs",
        "tests/e2e/fixtures/portfolio-clip.webm",
        "tests/e2e/homepage.mjs",
        "tests/e2e/work.mjs",
        "tests/e2e/browser.config.ts",
        "tests/integration/disposable-target.ts",
      ]) {
        await mkdir(join(app, file, ".."), { recursive: true });
        await copyFile(resolve(file), join(app, file));
      }

      await writeFile(
        join(app, "public/images/__engineering_fixture.json"),
        JSON.stringify({ fixture: environment.FREEMANCODZ_FIXTURE_ID }),
      );
    }

    await command("Build portfolio", process.execPath, [
      "node_modules/next/dist/bin/next",
      "build",
      "--webpack",
    ]);

    if (mode === "build-only") {
      return { code: 0 };
    }

    const port = await freePort();

    const origin = `http://127.0.0.1:${port}`;

    bookingProviders = await startStudyAbroadProviders();

    const browserEnvironment = {
      ...environment,
      FREEMANCODZ_FIXTURE_APP_ORIGIN: origin,
      HOMEPAGE_URL: origin,
      STUDY_ABROAD_FIXTURE_ORIGIN: bookingProviders.origin,
      STUDY_ABROAD_FIXTURE_INVITE: TEST_INVITE,
    };

    const server = spawn(
      process.execPath,
      [
        "--import",
        "./tests/e2e/study-abroad-providers.mjs",
        "node_modules/next/dist/bin/next",
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        cwd: app,
        env: {
          ...browserEnvironment,
          AIRTABLE_TOKEN: "fixture",
          BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_bookingfixture_fixture",
          VERCEL_BLOB_API_URL: `${bookingProviders.origin}/blob`,
          GOOGLE_CLIENT_ID: "fixture",
          GOOGLE_CLIENT_SECRET: "fixture",
          GOOGLE_REFRESH_TOKEN: "fixture",
          GOOGLE_CALENDAR_ID: "primary",
          VERCEL: "1",
          RATE_LIMIT_HMAC_SECRET: "disposable-shopping-assistant-fixture",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );

    let serverOutput = "";

    server.stdout.on("data", (chunk) => {
      serverOutput += chunk;
    });
    server.stderr.on("data", (chunk) => {
      serverOutput += chunk;
    });
    const exited = once(server, "exit");

    try {
      let ready = false;

      for (let attempt = 0; attempt < 100; attempt++) {
        try {
          const response = await fetch(`${origin}/images/__engineering_fixture.json`, {
            redirect: "error",
            signal: AbortSignal.timeout(1000),
          });

          ready =
            response.ok && (await response.json()).fixture === environment.FREEMANCODZ_FIXTURE_ID;
        } catch {
          /* Bound local startup polling only. */
        }

        if (ready || server.exitCode !== null) {
          break;
        }

        await delay(200);
      }

      if (!ready) {
        throw new Error("Fixture Next HTTP server did not become ready.");
      }

      for (const files of [["tests/e2e/portfolio.test.ts", "tests/e2e/study-abroad.test.ts"]]) {
        const output = await command(
          `Browser ${files.join(",")}`,
          process.execPath,
          [
            "--conditions=react-server",
            "--import",
            "tsx",
            "--test",
            "--test-reporter=tap",
            "--test-concurrency=1",
            ...files,
          ],
          app,
          browserEnvironment,
        );

        const summary = requirePassingTap(output);

        for (const field of Object.keys(counts)) {
          counts[field] += summary[field];
        }

        console.log(
          `Browser assertions: ${summary.pass}/${summary.tests} passed; zero skips or cancellations.`,
        );
      }
    } finally {
      server.kill("SIGTERM");
      const timer = setTimeout(() => server.kill("SIGKILL"), 5000);

      await exited;
      clearTimeout(timer);
      process.stdout.write(fixture.redact(serverOutput));
    }

    return { code: 0, counts };
  } finally {
    await bookingProviders?.close();
    await rm(temporary, { recursive: true, force: true });
    console.log("Only the task-created browser staging directory was removed.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const mode = process.argv[2]?.slice(2) ?? "all";

    if (process.argv.length > 3 || !["all", "browser-only", "build-only"].includes(mode)) {
      throw new Error("Use no argument, --browser-only, or --build-only.");
    }

    if (mode !== "build-only") {
      await browserPrerequisites();
    }

    await withDisposablePostgres(async (fixture) => {
      console.log(`Applied ${await fixture.prepare()} committed migrations and fixture seed.`);
      await runStagedPortfolio(fixture, mode);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
