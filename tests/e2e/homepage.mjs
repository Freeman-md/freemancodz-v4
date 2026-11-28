import { assertDisposableApp } from "../integration/disposable-target.ts";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { browserExecutables, homepageUrl as base, playwrightModule } from "./browser.config.ts";

await assertDisposableApp(base);

const { chromium, webkit } = await import(playwrightModule);

const artifacts = process.env.HOMEPAGE_ARTIFACTS;

const documentReady = { waitUntil: "domcontentloaded" };

const sections = [
  "hero-heading",
  "work",
  "experience",
  "services",
  "testimonials",
  "outside-engineering",
  "contact",
];

if (artifacts) {
  await mkdir(artifacts, { recursive: true });
}

async function focused(locator) {
  await locator.and(locator.page().locator(":focus")).waitFor();
}

async function verifyQuotePreview(control) {
  await control.waitFor();
  const { lineCount, sharesLastLine } = await control.evaluate((button) => {
    const text = button.closest(".home-quote-text");

    const words = Array.from(text.querySelectorAll(".home-quote-word"), (word) =>
      word.getBoundingClientRect(),
    );

    const last = words.at(-1);

    const label = button.getBoundingClientRect();

    const lineHeight = parseFloat(getComputedStyle(text).lineHeight);

    const lineCount = Math.round((last.top - words[0].top) / lineHeight) + 1;

    const sharesLastLine =
      Math.abs((label.top + label.bottom - last.top - last.bottom) / 2) < lineHeight / 2;

    return { lineCount, sharesLastLine };
  });

  assert.equal(lineCount, 4, "collapsed testimonial displays four lines of quote text");
  assert.ok(sharesLastLine, "read more shares the fourth line");
}

async function journey(browser, phone) {
  const viewport = phone ? { width: 390, height: 844 } : { width: 1440, height: 960 };

  const context = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
  });

  const page = await context.newPage();

  page.setDefaultTimeout(6500);

  const errors = [];

  page.on("pageerror", (error) => errors.push(error.message));
  const click = (locator) => (phone ? locator.tap() : locator.click());

  const theme = page.getByRole("switch", { name: "Dark mode" });

  const menu = page.locator(".site-mobile-menu");

  const menuButton = page.locator(".site-menu-trigger");

  try {
    await page.goto(base, documentReady);
    assert.deepEqual(
      await page
        .locator("main > section")
        .evaluateAll((elements) =>
          elements.map((element) => element.getAttribute("aria-labelledby")),
        ),
      sections,
    );
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    assert.equal(
      await page.getByRole("link", { name: "Explore my work" }).getAttribute("href"),
      "/#work",
    );
    assert.equal(
      await page.getByRole("link", { name: "Contact Me" }).getAttribute("href"),
      "mailto:freemanmadudili@gmail.com",
    );
    assert.deepEqual(
      await page.locator("#work").locator("xpath=../..").locator("article h3").allTextContents(),
      ["JPScents", "Debby Art & Prints", "Pay4Me / WithRadius"],
    );
    assert.equal(
      await page.getByRole("link", { name: "Visit JPScents website" }).getAttribute("href"),
      "https://jpscents.shop",
    );
    assert.equal(
      await page
        .getByRole("link", { name: "Visit Pay4Me / WithRadius website" })
        .getAttribute("href"),
      "https://withradius.com/",
    );
    assert.equal(await page.getByRole("link", { name: /Read .* case study/ }).count(), 3);
    assert.equal(
      await page.getByRole("link", { name: "View rest of work" }).getAttribute("href"),
      "/work",
    );
    assert.equal(
      await page.getByRole("link", { name: "Visit Debby Art & Prints website" }).count(),
      1,
    );

    if (phone) {
      const header = await page.locator(".site-nav").boundingBox();

      assert.equal(header.x, 12);
      assert.equal(header.y, 16);
      assert.equal(header.width, 366);
      await click(menuButton);
      await focused(menu.getByRole("link", { name: "Work" }));
      assert.equal(await page.locator("main").evaluate((element) => element.inert), true);
      await page.keyboard.press("Shift+Tab");
      await focused(menuButton);
      await page.keyboard.press("Shift+Tab");
      await focused(theme);
      await page.keyboard.press("Shift+Tab");
      await focused(menu.getByRole("link", { name: "Let’s talk" }));
      await click(theme);
      assert.equal(await menuButton.getAttribute("aria-expanded"), "true");
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("main").inert);
      await focused(menuButton);

      await page.emulateMedia({ reducedMotion: "no-preference" });
      await click(menuButton);
      await click(menuButton);
      assert.equal(await page.locator("main").evaluate((element) => element.inert), true);
      await click(menuButton);
      assert.equal(await menuButton.getAttribute("aria-expanded"), "true");
      await click(menuButton);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.waitForFunction(() => !document.querySelector("main").inert);
      await focused(menuButton);

      await click(menuButton);
      await click(menu.getByRole("link", { name: "Freeman" }));
      await page.waitForURL("**/#experience", documentReady);
      await focused(page.locator("#experience"));
    } else {
      await click(theme);
      await click(
        page
          .getByRole("navigation", { name: "Main navigation" })
          .getByRole("link", { name: "Freeman" }),
      );
      await page.waitForURL("**/#experience", documentReady);
    }

    await page.reload(documentReady);
    assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
    await page.waitForFunction(() => {
      const heading = document.querySelector("#experience").getBoundingClientRect();

      return heading.top >= 86 && heading.top < innerHeight / 2;
    });
    await click(theme);

    const pay4me = page.getByRole("button", { name: /2022–2023 Pay4Me/ });

    await click(pay4me);
    const closeDetail = page.getByRole("button", { name: "Close experience detail" });

    await focused(closeDetail);
    await page.keyboard.press("Escape");
    await closeDetail.waitFor({ state: "hidden" });
    await focused(pay4me);
    await click(pay4me);
    await click(closeDetail);
    await closeDetail.waitFor({ state: "hidden" });
    await focused(pay4me);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function visualEvidence(browser) {
  if (!artifacts) {
    return;
  }

  for (const [name, width, height] of [
    ["desktop", 1440, 960],
    ["phone", 390, 844],
    ["narrow", 320, 568],
    ["tablet", 768, 1024],
    ["landscape", 844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
      hasTouch: width < 700 || height < 450,
    });

    await page.goto(base, documentReady);
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const image of document.images) {
        if (image.loading === "lazy" && image.getClientRects().length) {
          image.loading = "eager";
        }
      }

      await Promise.all(
        Array.from(document.images)
          .filter((image) => image.getClientRects().length)
          .map((image) => image.decode()),
      );
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(
      () =>
        document
          .querySelector(".home-portrait-scroll")
          .style.getPropertyValue("--portrait-light") === "0.55",
    );
    await page.locator(".home-hero").evaluate(async (hero) => {
      await Promise.all(
        hero.getAnimations({ subtree: true }).map((animation) => animation.finished),
      );
    });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, name);
    await page.screenshot({
      path: join(artifacts, `${name}-dark.jpg`),
      fullPage: true,
      quality: 80,
    });
    await page.getByRole("switch", { name: "Dark mode" }).click();
    await page.screenshot({
      path: join(artifacts, `${name}-light.jpg`),
      fullPage: true,
      quality: 80,
    });
    if (height < 450) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await page.getByRole("link", { name: "Let’s talk" }).click();
      await page.waitForURL("**/#contact", documentReady);
    }

    await page.close();
  }

  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });

  await page.goto(base, documentReady);
  await page.locator(".home-hero-labels").waitFor();
  for (const [index, elapsed] of [200, 600, 1050, 1600, 2150].entries()) {
    await page.evaluate((time) => {
      for (const animation of document
        .querySelector(".home-hero")
        .getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = time;
      }
    }, elapsed);
    await page.screenshot({ path: join(artifacts, `hero-${index}.jpg`), quality: 75 });
  }

  for (const [index, fraction] of [0.8, 0.5, 0.2, 0.5, 0.8].entries()) {
    await page.locator(".home-timeline").evaluate(
      (rail, value) =>
        window.scrollBy({
          top: rail.getBoundingClientRect().top - innerHeight * value,
          behavior: "instant",
        }),
      fraction,
    );
    await page.waitForFunction((value) => {
      const rail = document.querySelector(".home-timeline");

      return (
        Math.abs(
          Number(rail.style.getPropertyValue("--rail-progress")) -
            Math.max(0, Math.min(1, (0.75 - value) / 0.5)),
        ) < 0.025
      );
    }, fraction);
    await page.screenshot({ path: join(artifacts, `rail-${index}.jpg`), quality: 75 });
  }

  await page.getByRole("button", { name: "Next testimonial" }).click();
  const more = page.getByRole("button", { name: "Read more of this testimonial" });

  await verifyQuotePreview(more);
  await page
    .locator(".home-testimonial")
    .evaluate((quote) =>
      window.scrollBy({ top: quote.getBoundingClientRect().top - 210, behavior: "instant" }),
    );
  await page
    .locator(".home-testimonial-reveal")
    .evaluate(async (section) =>
      Promise.all(section.getAnimations({ subtree: true }).map((animation) => animation.finished)),
    );
  await more.evaluate((button) => button.focus({ preventScroll: true }));
  await page.screenshot({ path: join(artifacts, "quote-0.jpg"), quality: 75 });
  await page.keyboard.press("Enter");
  const frame = page.locator(".home-quote-frame");

  await frame.evaluate((quote) => {
    const animation = quote.getAnimations()[0];

    animation.pause();
    animation.currentTime = 95;
  });
  await page.screenshot({ path: join(artifacts, "quote-1.jpg"), quality: 75 });
  await frame.evaluate((quote) => quote.getAnimations()[0].finish());
  await page.screenshot({ path: join(artifacts, "quote-2.jpg"), quality: 75 });
  await page.close();
}

for (const [engine, executablePath] of [
  [chromium, browserExecutables.chromium],
  [webkit, browserExecutables.webkit],
]) {
  const browser = await engine.launch({ executablePath });

  try {
    await journey(browser, false);
    await journey(browser, true);
    if (engine === chromium) {
      await visualEvidence(browser);
    }
  } finally {
    await browser.close();
  }
}
