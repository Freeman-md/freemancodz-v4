import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { type BookingPage, withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";
import { checkTouchSwipe } from "./featured-work-touch";

async function belowHeader(page: BookingPage, id: string) {
  await page.waitForFunction(
    (fragment: string) => {
      const top = document.getElementById(fragment)?.getBoundingClientRect().top;

      const header = document.querySelector(".site-nav")?.getBoundingClientRect().bottom;

      return (
        top !== undefined && header !== undefined && top >= header - 1 && top < innerHeight / 2
      );
    },
    id,
    { timeout: 6500 },
  );
}

async function checkDelayedFragment(page: BookingPage, scrollAway: boolean) {
  const scripts = "**/_next/static/**/*.js";

  let releaseScripts = () => {};

  const delayed = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });

  await page.route(scripts, async (route: { continue: () => Promise<void> }) => {
    await delayed;
    await route.continue();
  });

  try {
    const scenario = scrollAway ? "interrupted" : "followed";

    await page.goto(homepageUrl + `/services?fixture=${scenario}#outreach-toolkit`, {
      waitUntil: "commit",
    });
    await belowHeader(page, "outreach-toolkit");
    assert.equal(await page.locator(".outreach-metrics-scroll").count(), 0);
    if (scrollAway) {
      await page.keyboard.press("Home");
      await page.waitForFunction(() => scrollY === 0);
    }
  } finally {
    releaseScripts();
    await page.unrouteAll({ behavior: "wait" });
  }

  await page.locator(".outreach-metrics-scroll").waitFor();
  if (scrollAway) {
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
    assert.equal(await page.evaluate(() => scrollY), 0);
  } else {
    await belowHeader(page, "outreach-toolkit");
  }

  assert.equal(new URL(page.url()).hash, "#outreach-toolkit");
}

async function checkFooter(page: BookingPage) {
  const control = page.locator(".site-back-to-top");

  await page.goto(homepageUrl + "/work");
  await control.waitFor({ state: "hidden" });
  assert.equal(await control.getAttribute("tabindex"), "-1");
  await page.locator(".site-footer-copyright").scrollIntoViewIfNeeded();
  await control.waitFor();
  assert.equal(await control.getAttribute("tabindex"), "0");
  assert.equal(
    await control.evaluate((button: HTMLElement) => {
      const row = button.parentElement?.getBoundingClientRect();

      return Boolean(row && Math.abs(row.right - button.getBoundingClientRect().right) <= 1);
    }),
    true,
  );
  await control.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => scrollY === 0);
  await control.waitFor({ state: "hidden" });
}

async function checkPreviousProjectLinks(page: BookingPage) {
  const previousProjects = [
    ["debby-art-prints", "debby-arts"],
    ["email-pa", "email-pa"],
    ["across-the-horizon", "across-the-horizon"],
  ];

  for (const [fragment, slug] of previousProjects) {
    await page.goto(`${homepageUrl}/#${fragment}`);
    await belowHeader(page, fragment);
    await page.reload();
    await belowHeader(page, fragment);
    await page.locator(`a#${fragment}`).click();
    await page.waitForURL(`**/work/${slug}`);
  }
}

async function checkExamples(page: BookingPage) {
  await page.goto(homepageUrl + "/#work");
  await belowHeader(page, "work");
  const work = page.locator("#moments");

  const rail = work.locator("ul");

  assert.deepEqual(await rail.locator("h3").allTextContents(), [
    "Intelligent e-commerce for your business.",
    "Payments that work across borders.",
    "From enquiry to booked appointment.",
  ]);
  await work.getByRole("button", { name: "Next featured example" }).click();
  await page.waitForFunction(() =>
    document.querySelector("#moments [role=status]")?.textContent?.includes("Showing Payments"),
  );
  await rail.focus();
  await page.keyboard.press("End");
  await page.waitForFunction(() =>
    document.querySelector("#moments [role=status]")?.textContent?.includes("Showing From enquiry"),
  );
  assert.equal(
    await rail.evaluate((element: HTMLElement) => getComputedStyle(element).scrollBehavior),
    "auto",
  );
  assert.equal(
    await work
      .locator(".featured-work-visual")
      .first()
      .evaluate((visual: HTMLElement) =>
        visual.getAnimations({ subtree: true }).some(({ playState }) => playState === "running"),
      ),
    false,
  );
  await work.getByRole("link", { name: "Read case study about Study Abroad Workflow" }).click();
  await page.waitForURL("**/work/study-abroad-workflow");
  await page.getByRole("heading", { level: 1, name: "Study Abroad Workflow" }).waitFor();
  await page.getByText(/The public illustration uses a fictional enquiry/).waitFor();
  assert.equal(await page.locator("video").count(), 0);
  assert.equal(await page.locator('a[href*="/workflows/study-abroad"]').count(), 0);
  await page.getByRole("navigation", { name: "Footer" }).waitFor();
  const services = page.locator(".site-nav-links").getByText("Services", { exact: true });

  assert.equal(await services.getAttribute("href"), "/services");
  if (await services.isVisible()) {
    await services.click();
    await page.waitForURL("**/services");
  }
}

for (const engine of ["chromium", "webkit"] as const) {
  test(`${engine}: public fragments, footer and featured work`, { timeout: 90_000 }, async () => {
    await assertDisposableApp(homepageUrl);
    await withBookingBrowser(
      engine,
      { phone: engine === "webkit", desktopHeight: 900, reducedMotion: "no-preference" },
      async (page) => {
        await checkDelayedFragment(page, false);
        await page.reload();
        await belowHeader(page, "outreach-toolkit");
        await checkDelayedFragment(page, true);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(homepageUrl);
        const skip = page.getByRole("link", { name: "Skip to content" });

        await skip.focus();
        await skip.press("Enter");
        await page.locator("#main-content:focus").waitFor();
        await page.goto(homepageUrl + "/services/assessment/book?checkout=returned#booking-status");
        await belowHeader(page, "booking-status");
        await page.goto(homepageUrl);
        await page.getByRole("link", { name: "Explore the assessment" }).click();
        await page.waitForURL("**/services#workflow-assessment");
        await belowHeader(page, "workflow-assessment");
        await page.goBack();
        assert.equal(new URL(page.url()).pathname, "/");
        await page.goForward();
        await belowHeader(page, "workflow-assessment");
        await checkFooter(page);
        await checkExamples(page);
        await checkPreviousProjectLinks(page);
        if (engine === "chromium") {
          await checkTouchSwipe(page);
        }
      },
    );
  });
}
