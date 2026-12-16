import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { homepageUrl as base } from "./browser.config.ts";

const mediaBase = process.env.PORTFOLIO_MEDIA_FIXTURE_URL;

const artifacts = process.env.PORTFOLIO_ARTIFACTS;

const documentReady = { waitUntil: "domcontentloaded" };

export async function capture(browser) {
  if (!artifacts) {
    return;
  }

  await mkdir(artifacts, { recursive: true });
  for (const [name, width, height] of [
    ["desktop", 1440, 960],
    ["phone", 390, 844],
    ["narrow", 320, 640],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });

    page.setDefaultTimeout(8500);
    for (const [subject, path] of [
      ["work", "/work"],
      ["jpscents", "/work/jpscents"],
      ["exploration", "/work/interface-studies"],
      ["automation", "/work/email-pa"],
    ]) {
      await page.goto(base + path, documentReady);

      const artwork = "main img[alt]:not([alt=''])";

      await page.locator(artwork).evaluateAll((images) => {
        for (const image of images) {
          image.loading = "eager";
        }
      });

      await page.waitForFunction(
        (selector) =>
          document.fonts.status === "loaded" &&
          Array.from(document.querySelectorAll(selector)).every(
            (image) => image.complete && image.naturalWidth > 0,
          ),
        artwork,
      );
      await page.evaluate(() => window.scrollTo(0, 0));
      const actualWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      assert.equal(actualWidth, width, `${subject} ${name} has no horizontal overflow`);
      await page.screenshot({
        path: join(artifacts, `${subject}-${name}-dark.jpg`),
        fullPage: true,
        quality: 80,
      });
      await page.getByRole("switch", { name: "Dark mode" }).click();
      assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        `${subject} ${name} light has no horizontal overflow`,
      );
      await page.screenshot({
        path: join(artifacts, `${subject}-${name}-light.jpg`),
        fullPage: true,
        quality: 80,
      });
      await page.getByRole("switch", { name: "Dark mode" }).click();
    }

    await page.close();
  }
}

export async function playback(browser) {
  if (!mediaBase) {
    return;
  }

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  page.setDefaultTimeout(8500);
  await page.goto(`${mediaBase}/work/jpscents`, documentReady);
  assert.deepEqual(await page.locator(".case-media h3").allTextContents(), ["Before", "After"]);
  const frames = await page.locator(".case-media-frame").all();

  const first = await frames[0].boundingBox();

  const second = await frames[1].boundingBox();

  assert.ok(first && second && Math.abs(first.width / first.height - 16 / 9) < 0.03);
  assert.equal(Math.round(first.width), Math.round(second.width));
  assert.ok(Math.abs(first.y - second.y) < 2);
  const after = page.locator(".case-media").last();

  const video = after.locator("video");

  await video.scrollIntoViewIfNeeded();
  const pause = page.getByRole("button", { name: "Pause After" });

  const play = page.getByRole("button", { name: "Play After" });

  await pause.waitFor();
  assert.equal(
    await video.evaluate((element) => element.muted && element.loop && !element.paused),
    true,
  );
  if (artifacts && browser.browserType().name() === "chromium") {
    await after.screenshot({ path: join(artifacts, "media-playing.png") });
  }

  await pause.click();
  await play.waitFor();
  await page.locator("h1").scrollIntoViewIfNeeded();
  await video.scrollIntoViewIfNeeded();
  await play.waitFor();
  assert.equal(await video.evaluate((element) => element.paused), true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload(documentReady);
  await video.scrollIntoViewIfNeeded();
  await play.waitFor();
  assert.equal(await video.evaluate((element) => element.paused && Boolean(element.poster)), true);
  if (artifacts && browser.browserType().name() === "chromium") {
    await after.screenshot({ path: join(artifacts, "media-reduced-motion.png") });
  }

  await play.click();
  await pause.waitFor();
  await page.locator("h1").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector(".case-media:last-child video").paused);

  await page.route("**/videos/portfolio-clip.webm", (route) =>
    route.fulfill({ status: 404, body: "Fixture unavailable" }),
  );
  await page.reload(documentReady);
  await video.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector(".case-media:last-child video").error);
  assert.equal(await play.count(), 0);
  await after.locator("img").waitFor();

  await page.close();
  console.log(
    `${browser.browserType().name()} controlled playback, pause retention, and reduced motion passed`,
  );
}
