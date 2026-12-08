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
            .getByRole("heading", { name: "From first click. To a job well done." })
            .waitFor();
          assert.equal(await page.getByRole("button", { name: "Open portfolio chat" }).count(), 0);
          assert.equal(await page.getByRole("button", { name: "Request services" }).count(), 0);
          assert.equal(await page.locator('[aria-label^="Questions about"]').count(), 0);
          for (const id of [
            "work",
            "experience",
            "services",
            "testimonials",
            "outside-engineering",
            "contact",
          ]) {
            assert.equal(await page.locator(`#${id}`).count(), 1, id);
          }

          const theme = page.getByRole("switch", { name: "Dark mode" });

          await theme.click();
          assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
          await page.reload();
          assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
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
            await page.getByRole("link", { name: "Contact Me", exact: true }).getAttribute("href"),
            "mailto:freemanmadudili@gmail.com",
          );

          await page.getByRole("link", { name: "View rest of work" }).click();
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
          await page.getByRole("link", { name: "Read JPScents case study" }).click();
          await page.waitForURL("**/work/jpscents");
          await page.getByRole("heading", { name: "JPScents", level: 1, exact: true }).waitFor();
          await page.waitForFunction(() => document.title.startsWith("JPScents"));
          assert.match(await page.title(), /^JPScents/);
          assert.equal(
            await page.locator('head link[rel="canonical"][href$="/work/jpscents"]').count(),
            1,
          );
          await page.getByRole("heading", { name: "The outcome" }).waitFor();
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
                (await context.request.post(`${homepageUrl}${path}`, { data: {} })).status(),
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

for (const engine of ["chromium", "webkit"] as const) {
  test(`${engine}: shopping assistant offer, poster and enquiry`, { timeout: 90_000 }, async () => {
    await assertDisposableApp(homepageUrl);
    const browsers = await import(playwrightModule);

    const browser = await browsers[engine].launch({ executablePath: browserExecutables[engine] });

    try {
      for (const width of [1440, 390, 320]) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          isMobile: width < 700,
          hasTouch: width < 700,
          reducedMotion: "reduce",
        });

        try {
          const page = await context.newPage();

          const path = "/services/shopping-assistant";

          const title = "A shopping assistant for your online store.";

          if (width === 1440) {
            await page.goto(homepageUrl);
            const automation = page.getByRole("article").filter({
              has: page.getByRole("heading", { name: "Automation + AI", exact: true }),
            });

            await automation
              .getByRole("link", { name: "See the shopping assistant pilot" })
              .click();
            await page.waitForURL(`**${path}`);
            const sitemap = await context.request.get(`${homepageUrl}/sitemap.xml`);

            assert.equal(sitemap.status(), 200);
            assert.match(
              await sitemap.text(),
              /<loc>https?:\/\/[^<]+\/services\/shopping-assistant<\/loc>/,
            );
          } else {
            assert.equal((await page.goto(`${homepageUrl}${path}`))?.status(), 200);
          }

          const heading = page.getByRole("heading", { name: title, level: 1 });

          const intro = page.getByRole("link", {
            name: "Request a pilot walkthrough",
            exact: true,
          });

          const demo = page.getByRole("region", {
            name: "From product question to confirmed basket",
          });

          const enquiry = page.getByRole("region", { name: "See how it could work in your shop" });

          await heading.waitFor();
          assert.equal(await page.locator(`link[rel="canonical"][href$="${path}"]`).count(), 1);
          assert.equal(
            await page.locator('meta[property="og:title"]').getAttribute("content"),
            title,
          );
          assert.equal(
            await page.locator(`meta[property="og:url"][content$="${path}"]`).count(),
            1,
          );
          assert.equal(await page.locator('meta[property="og:image"]').count(), 1);
          assert.equal(
            await page.getByRole("heading", { name: "Start with one store" }).isVisible(),
            true,
          );
          assert.equal(await demo.getByText("Sample catalogue").isVisible(), true);
          const poster = demo.getByText("Video coming soon");

          assert.equal(await poster.isVisible(), true);
          assert.equal(
            await demo.getByRole("heading", { name: "Demo transcript" }).isVisible(),
            true,
          );
          assert.equal(
            await demo.getByText(/approves the change and sees their updated basket/).isVisible(),
            true,
          );

          const [introBox, demoBox] = await Promise.all([
            heading.boundingBox(),
            demo.boundingBox(),
          ]);

          assert.ok(introBox && demoBox);
          if (width === 1440) {
            assert.ok(demoBox.x >= introBox.x + introBox.width);
          } else {
            assert.ok(demoBox.y > introBox.y + introBox.height);
          }

          assert.equal(await intro.count(), 2);
          for (const link of await intro.all()) {
            const href = await link.getAttribute("href");

            assert.ok(href);
            const draft = new URL(href);

            assert.equal(draft.protocol, "mailto:");
            assert.equal(draft.pathname, "freemanmadudili@gmail.com");
            assert.equal(draft.searchParams.get("subject"), "Shopping assistant pilot walkthrough");
            assert.equal(
              draft.searchParams.get("body"),
              "Store URL:\r\n\r\nCheckout platform, if known:\r\n\r\nWhat do shoppers ask your team most?",
            );
          }

          for (const text of [
            "freemanmadudili@gmail.com",
            "Store URL",
            "Checkout platform, if known",
            "What do shoppers ask your team most?",
          ]) {
            assert.equal(await enquiry.getByText(text, { exact: true }).isVisible(), true);
          }

          await page.keyboard.press("Tab");
          await intro.first().focus();
          assert.equal(
            await intro.first().evaluate((element: Element) => {
              return (
                element.matches(":focus-visible") &&
                getComputedStyle(element).outlineStyle === "solid"
              );
            }),
            true,
          );
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
          const theme = page.getByRole("switch", { name: "Dark mode" });

          const initialTheme = await page.locator("html").getAttribute("data-theme");

          await theme.click();
          assert.notEqual(await page.locator("html").getAttribute("data-theme"), initialTheme);
          assert.equal(await poster.isVisible(), true);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        } finally {
          await context.close();
        }
      }
    } finally {
      await browser.close();
    }
  });
}
