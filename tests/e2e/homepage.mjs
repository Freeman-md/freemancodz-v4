import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { assertDisposableApp } from "../integration/disposable-target.ts";
import { browserExecutables, homepageUrl, playwrightModule } from "./browser.config.ts";

await assertDisposableApp(homepageUrl);

const browsers = await import(playwrightModule);

async function verifyFooter(page, wraps) {
  const footer = page.getByRole("contentinfo");

  await footer.getByRole("link", { name: "Freeman Madudili home" }).locator("img").waitFor();

  const links = footer.getByRole("navigation", { name: "Footer" }).getByRole("link");

  assert.deepEqual(await links.allTextContents(), [
    "Portfolio",
    "LinkedIn",
    "GitHub",
    "Contra",
    "Email",
  ]);
  assert.equal(await links.locator("svg").count(), 5);
  assert.equal(await footer.getByRole("link", { name: "Web apps" }).count(), 0);
  assert.equal(await footer.getByRole("link", { name: "Mobile apps" }).count(), 0);

  const positions = await links.evaluateAll((anchors) =>
    anchors.map((link) => {
      const { left, right, top } = link.getBoundingClientRect();

      return { href: link.getAttribute("href"), left, right, top };
    }),
  );

  assert.deepEqual(
    positions.map(({ href }) => href),
    [
      "/",
      "https://www.linkedin.com/in/freeman-madudili-9864101a2/",
      "https://github.com/Freeman-md",
      "https://contra.com/freeman_madudili_xs81lv56",
      "mailto:freemanmadudili@gmail.com",
    ],
  );
  assert.equal(new Set(positions.map(({ top }) => Math.round(top))).size > 1, wraps);
  assert.ok(positions.every(({ left, right }) => left >= 0 && right <= page.viewportSize().width));
}

const artifacts = process.env.HOMEPAGE_ARTIFACTS;

if (artifacts) {
  await mkdir(artifacts, { recursive: true });
}

for (const engine of ["chromium", "webkit"]) {
  const browser = await browsers[engine].launch({ executablePath: browserExecutables[engine] });

  try {
    for (const [name, width, height] of [
      ["desktop", 1280, 720],
      ["mobile", 365, 928],
    ]) {
      const context = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
        hasTouch: name === "mobile",
      });

      try {
        const page = await context.newPage();

        await page.goto(homepageUrl);
        await page
          .getByRole("heading", { name: "From first click. To a job well done." })
          .waitFor();
        await page
          .getByRole("img", { name: "Animated illustration of building software" })
          .locator("svg")
          .waitFor();

        await verifyFooter(page, name === "mobile");

        const themeToggle = page.getByRole("switch", { name: "Dark mode" });

        for (const theme of ["dark", "light"]) {
          await page.waitForFunction(
            (current) => document.documentElement.dataset.theme === current,
            theme,
          );
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
          if (artifacts && engine === "chromium") {
            await page.screenshot({ path: join(artifacts, `${name}-${theme}.png`) });
          }

          if (theme === "dark") {
            await themeToggle.click();
            await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
            await page.reload();
          }
        }

        const faq = page.locator("#faq").getByRole("button").first();

        await faq.click();
        assert.equal(await faq.getAttribute("aria-expanded"), "true");
        await faq.press("Enter");
        assert.equal(await faq.getAttribute("aria-expanded"), "false");

        await page.getByRole("button", { name: "Next topics" }).click();
        await page.waitForFunction(() => document.querySelector("#languages ul").scrollLeft > 0);
        await page.getByRole("link", { name: "Experience", exact: true }).click();
        await page.waitForFunction(() => document.querySelector("#experience").open);
        await page.locator("#experience summary:focus").waitFor();
        await page.reload();
        await page.waitForFunction(() => document.querySelector("#experience").open);
        await page.getByRole("button", { name: /2022.*2023.*Pay4Me/ }).waitFor();

        await page.getByRole("link", { name: "Explore the assessment" }).click();
        await page.waitForURL("**/services#workflow-assessment");
        await page
          .getByRole("heading", { name: "What could this look like for your business?" })
          .waitFor();
        await verifyFooter(page, name === "mobile");
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}
