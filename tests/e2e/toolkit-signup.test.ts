import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "pg";
import { assertDisposableApp, assertDisposableTarget } from "../integration/disposable-target";
import { withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";

test(
  "The public toolkit shows only eligible totals and the same confirmation for repeats",
  { timeout: 60_000 },
  async () => {
    await assertDisposableApp(homepageUrl);
    const connectionString = await assertDisposableTarget(process.env.PORTFOLIO_TEST_DATABASE_URL);

    const database = new Client({ connectionString });

    const path = homepageUrl + "/services-old";

    const email = "visitor-m4@example.test";

    await database.connect();
    try {
      await withBookingBrowser(
        "chromium",
        { phone: false, desktopHeight: 900, reducedMotion: "reduce" },
        async (page) => {
          await page.route(
            path,
            async (route: {
              request: () => { method: () => string; headers: () => Record<string, string> };
              continue: (options?: { headers: Record<string, string> }) => Promise<void>;
            }) => {
              if (route.request().method() !== "POST") {
                return route.continue();
              }

              return route.continue({
                headers: { ...route.request().headers(), "x-vercel-forwarded-for": "192.0.2.16" },
              });
            },
          );
          await page.goto(path + "#outreach-toolkit");
          const badge = page.locator(".outreach-toolkit-signups");

          const form = page.locator(".outreach-toolkit-form");

          assert.equal(await badge.count(), 0);
          const messages = [];

          for (const input of [email, email.toUpperCase()]) {
            await form.getByRole("textbox").fill(input);
            await form.getByRole("button", { name: "Email me when it’s ready" }).click();
            const feedback = form.locator('[data-status="registered"]');

            await feedback.waitFor();
            messages.push(await feedback.textContent());
          }

          assert.equal(
            messages[0],
            "You’re on the list. I’ll email you the toolkit when it’s ready.",
          );
          assert.equal(messages[0], messages[1]);
          const saved = await database.query(
            "SELECT count(*)::int AS saved FROM outreach_toolkit_registrations WHERE email = $1",
            [email],
          );

          assert.equal(saved.rows[0].saved, 1);
          assert.equal(await badge.count(), 0);
          await database.query(
            "UPDATE outreach_toolkit_registrations SET created_at = '2001-02-02T23:59:59.999Z' WHERE email = $1",
            [email],
          );
          await page.reload();
          await badge.getByText("1+ signups", { exact: true }).waitFor();
          await database.query(
            "INSERT INTO outreach_toolkit_registrations (email, created_at) VALUES ($1, '2001-02-03T00:00:00Z')",
            ["second-m4@example.test"],
          );
          await page.reload();
          await badge.getByText("2+ signups", { exact: true }).waitFor();
          assert.equal(await page.getByText(email, { exact: true }).count(), 0);
          await database.query(
            "ALTER TABLE outreach_toolkit_registrations RENAME TO fixture_unavailable_toolkit",
          );
          try {
            await page.reload({ waitUntil: "networkidle" });
            await form.getByRole("button", { name: "Email me when it’s ready" }).waitFor();
            assert.equal(await badge.count(), 0);
          } finally {
            await database.query(
              "ALTER TABLE fixture_unavailable_toolkit RENAME TO outreach_toolkit_registrations",
            );
          }
        },
      );
    } finally {
      await database.end();
    }
  },
);
