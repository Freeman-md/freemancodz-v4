import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { requirePassingTap } from "../integration/disposable-postgres.ts";
import {
  BOOKING_FIXTURE_PROOF,
  STRIPE_FIXTURE_SIGNING_SECRET,
  startStudyAbroadProviders,
  TEST_INVITE,
} from "./study-abroad-providers.mjs";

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

export async function runPortfolioBrowserSession({
  app,
  environment,
  fixture,
  command,
  browserTests,
}) {
  const port = await freePort();

  const origin = `http://127.0.0.1:${port}`;

  const bookingProviders = await startStudyAbroadProviders();

  try {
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
          GOOGLE_CALENDAR_ID: "fixture-booking",
          VERCEL: "1",
          STRIPE_SECRET_KEY: "sk_test_disposable_fixture_only",
          STRIPE_WEBHOOK_SECRET: STRIPE_FIXTURE_SIGNING_SECRET,
          RESEND_API_KEY: "disposable-resend-fixture",
          RESEND_FROM_EMAIL: "Freemancodz <sender@example.test>",
          RATE_LIMIT_HMAC_SECRET: BOOKING_FIXTURE_PROOF,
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

      const output = await command(
        `Browser ${browserTests.join(",")}`,
        process.execPath,
        [
          "--conditions=react-server",
          "--import",
          "tsx",
          "--test",
          "--test-reporter=tap",
          "--test-concurrency=1",
          ...browserTests,
        ],
        app,
        browserEnvironment,
      );

      const counts = requirePassingTap(output);

      console.log(
        `Browser assertions: ${counts.pass}/${counts.tests} passed; zero skips or cancellations.`,
      );

      return { code: 0, counts };
    } finally {
      server.kill("SIGTERM");
      const timer = setTimeout(() => server.kill("SIGKILL"), 5000);

      await exited;
      clearTimeout(timer);
      process.stdout.write(fixture.redact(serverOutput));
    }
  } finally {
    await bookingProviders.close();
  }
}
