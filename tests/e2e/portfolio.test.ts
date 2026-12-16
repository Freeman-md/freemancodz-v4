import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { browserExecutables, homepageUrl, playwrightModule } from "./browser.config";

for (const engine of ["chromium", "webkit"] as const) {
  for (const phone of [false, true]) {
    test(
      `${engine} ${phone ? "phone" : "desktop"}: portfolio and Contact work after assistant retirement`,
      { timeout: 90_000 },
      async () => {
        await assertDisposableApp(homepageUrl);
        const browsers = await import(playwrightModule);

        const browser = await browsers[engine].launch({
          executablePath: browserExecutables[engine],
        });

        const context = await browser.newContext({
          viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: "reduce",
        });

        const page = await context.newPage();

        const errors: string[] = [];

        const retiredRequests: string[] = [];

        page.on("pageerror", (error: Error) => errors.push(error.message));
        page.on("request", (request: { url(): string }) => {
          if (/\/api\/(chat|workflow|internal\/workflow-runner)(?:[/?]|$)/.test(request.url())) {
            retiredRequests.push(request.url());
          }
        });
        try {
          await page.goto(homepageUrl);
          await page
            .getByRole("heading", {
              name: "From first click. To a job well done.",
            })
            .waitFor();
          assert.equal(await page.getByRole("button", { name: "Open portfolio chat" }).count(), 0);
          assert.equal(await page.getByRole("button", { name: "Request services" }).count(), 0);
          assert.equal(await page.locator('[aria-label^="Questions about"]').count(), 0);
          for (const id of ["work", "experience", "how", "testimonials", "faq", "contact"]) {
            assert.equal(await page.locator(`#${id}`).count(), 1, id);
          }

          const theme = page.getByRole("switch", { name: "Dark mode" });

          await theme.click();
          assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
          await page.reload();
          assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
          await page.getByRole("link", { name: "Experience", exact: true }).click();
          const stop = page.getByRole("button", { name: /2022.*2023.*Pay4Me/ });

          await stop.click();
          const detail = page.getByRole("dialog");

          await detail.getByRole("heading", { name: "Pay4Me", exact: true }).waitFor();
          await detail.getByRole("button", { name: "Close experience detail" }).click();
          await detail.waitFor({ state: "hidden" });
          assert.equal(
            await stop.evaluate((element: Element) => element === document.activeElement),
            true,
          );
          assert.equal(
            await page
              .getByRole("link", {
                name: "Contact Freeman Madudili",
                exact: true,
              })
              .getAttribute("href"),
            "mailto:freemanmadudili@gmail.com",
          );

          const featured = page.getByRole("link", {
            name: "Read case study about JPScents checkout",
          });

          assert.equal(await featured.getAttribute("href"), "/work/jpscents");
          const portfolio = page.getByRole("link", { name: "Browse case studies" }).first();

          assert.equal(await portfolio.getAttribute("href"), "/work");
          assert.equal(await portfolio.getAttribute("target"), null);
          await portfolio.click();
          await page.waitForURL("**/work");
          await page.getByRole("heading", { name: "/ SELECTED WORK" }).waitFor();
          assert.equal(await page.locator(".home-project").count(), 8);
          assert.equal(await page.getByText("Portfolio Assistant", { exact: true }).count(), 0);
          await page.getByRole("button", { name: "Explorations", exact: true }).click();
          await page.waitForFunction(
            () => document.querySelectorAll("#catalogue-results article").length === 3,
          );
          assert.equal(await page.locator(".home-project").count(), 3);
          await page.getByRole("button", { name: "Real projects", exact: true }).click();
          await page.waitForFunction(
            () => document.querySelectorAll("#catalogue-results article").length === 5,
          );
          assert.equal(await page.locator(".home-project").count(), 5);
          await page.getByRole("link", { name: "Read case study about JPScents" }).click();
          await page.waitForURL("**/work/jpscents");
          await page.getByRole("heading", { name: "JPScents", level: 1, exact: true }).waitFor();
          await page.waitForFunction(() => document.title.startsWith("JPScents"));
          assert.match(await page.title(), /^JPScents/);
          assert.equal(
            await page.locator('head link[rel="canonical"][href$="/work/jpscents"]').count(),
            1,
          );
          await page.getByRole("heading", { name: "The outcome" }).waitFor();
          await page.getByRole("link", { name: "All case studies" }).click();
          await page.waitForURL("**/work");
          await page.getByRole("heading", { name: "/ SELECTED WORK" }).waitFor();
          assert.equal(await page.locator(".case-questions").count(), 0);
          assert.deepEqual(retiredRequests, []);
          assert.deepEqual(errors, []);
          for (const path of [
            "/api/chat",
            "/api/workflow/approve",
            "/api/workflow/discard",
            "/api/internal/workflow-runner",
            "/work/portfolio-assistant",
          ]) {
            const response = await context.request.get(`${homepageUrl}${path}`);

            assert.equal(response.status(), 404, path);
            if (path.startsWith("/api/")) {
              assert.equal(
                (
                  await context.request.post(`${homepageUrl}${path}`, {
                    data: {},
                  })
                ).status(),
                404,
                path,
              );
            }
          }
        } finally {
          await context.close();
          await browser.close();
        }
      },
    );
  }
}

test(
  "existing homepage navigation and Work journeys remain functional",
  { timeout: 180_000 },
  async () => {
    await assertDisposableApp(homepageUrl);
    for (const file of ["./homepage.mjs", "./work.mjs"]) {
      await import(file);
    }
  },
);

test("an invalid study abroad invite has no video player", async () => {
  await assertDisposableApp(homepageUrl);
  const response = await fetch(`${homepageUrl}/workflows/study-abroad?uuid=invalid-invite`);

  assert.equal(response.status, 404);
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  const html = await response.text();

  assert.match(html, /This walkthrough link wasn’t found/);
  assert.doesNotMatch(html, /<video\b/i);
});
