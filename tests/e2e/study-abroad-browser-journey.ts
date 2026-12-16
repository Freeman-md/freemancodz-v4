import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import type { BookingBrowser, BookingPage } from "./booking-browser";
import { homepageUrl } from "./browser.config";

export function studyAbroadBookingLocators(page: BookingPage) {
  const booking = page.getByRole("region", {
    name: "Book a call about your admissions workflow",
  });

  const grid = booking.getByRole("region", { name: "Weekly available times" });

  const slots = grid.locator("[data-booking-slot]");

  const stepFrame = booking.locator(".booking-step-shell");

  return { booking, grid, slots, stepFrame };
}

export async function playStudyAbroadWalkthrough(
  page: BookingPage,
  engine: BookingBrowser,
  phone: boolean,
) {
  const { booking, grid, slots } = studyAbroadBookingLocators(page);

  const player = page.locator("video");

  await page.route("**/*.blob.vercel-storage.com/**", (route: { abort(): Promise<void> }) =>
    route.abort(),
  );

  const clip = await readFile(new URL("./fixtures/portfolio-clip.webm", import.meta.url));

  const playClip = engine === "chromium" && !phone;

  await page.route(
    /\.blob\.vercel-storage\.com\/.*\/walkthrough\.mp4(?:\?|$)/,
    (route: {
      fulfill(options: {
        body: Buffer;
        contentType: string;
        headers: Record<string, string>;
      }): Promise<void>;
    }) =>
      route.fulfill({
        body: clip,
        contentType: "video/webm",
        headers: { "access-control-allow-origin": "*" },
      }),
  );

  const invite = process.env.STUDY_ABROAD_FIXTURE_INVITE;

  assert.ok(invite);

  const link = `${homepageUrl}/workflows/study-abroad?uuid=${invite}`;

  await page.goto(`${homepageUrl}/work`);
  const workContent = await page.locator("#catalogue-results").boundingBox();

  await page.getByRole("switch", { name: "Dark mode" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  const invalid = await page.goto(`${homepageUrl}/workflows/study-abroad?uuid=invalid-invite`);

  assert.equal(invalid?.status(), 404);
  await page.getByRole("heading", { name: "This walkthrough link wasn’t found" }).waitFor();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  assert.equal(await player.count(), 0);

  async function finishWalkthrough() {
    const response = await page.goto(link);

    assert.equal(response?.status(), 200);
    await player.waitFor();

    assert.equal(await booking.count(), 0);
    assert.deepEqual(
      await player.evaluate((video: HTMLVideoElement) => ({
        autoplay: video.autoplay,
        muted: video.muted,
        paused: video.paused,
        preload: video.preload,
        controls: video.controls,
        inline: video.playsInline,
        captions: Boolean(video.querySelector('track[kind="captions"][srclang="en"][default]')),
      })),
      {
        autoplay: false,
        muted: false,
        paused: true,
        preload: "metadata",
        controls: true,
        inline: true,
        captions: true,
      },
    );

    if (playClip) {
      await player.press("Space");
      await page.waitForFunction(() => {
        const video = document.querySelector("video");

        return video?.ended && video.currentTime > 0;
      });
    } else {
      await player.dispatchEvent("ended");
    }

    await slots.first().waitFor();
  }

  await finishWalkthrough();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

  const heading = await page.locator("#walkthrough-heading").boundingBox();

  const nav = await page.locator(".site-nav").boundingBox();

  const video = await page.locator("video").boundingBox();

  const picker = await booking.boundingBox();

  assert.ok(workContent && heading && nav && video && picker);
  assert.ok(
    heading.y - (nav.y + nav.height) >= (phone ? 32 : 48) - 1,
    "The heading should clear the fixed nav",
  );
  assert.ok(Math.abs(heading.x - workContent.x) <= 1, "The heading should align with Work");
  for (const frame of [workContent, picker]) {
    assert.ok(Math.abs(video.x - frame.x) <= 1, "The left content edges should align");
    assert.ok(
      Math.abs(video.x + video.width - (frame.x + frame.width)) <= 1,
      "The right content edges should align",
    );
  }

  if (phone) {
    assert.equal(
      await grid.evaluate((element: HTMLElement) => element.scrollWidth > element.clientWidth),
      true,
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
  }

  return finishWalkthrough;
}
