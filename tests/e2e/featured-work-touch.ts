import assert from "node:assert/strict";
import type { BookingPage } from "./booking-browser";
import { homepageUrl } from "./browser.config";

export async function checkTouchSwipe(page: BookingPage) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(homepageUrl + "/#work");
  const rail = page.locator("#featured-work-list");

  await rail.scrollIntoViewIfNeeded();
  await page.waitForFunction(
    () =>
      document
        .querySelector("#featured-work-list .featured-work-visual")
        ?.getAnimations({ subtree: true }).length,
  );
  const bounds = await rail.boundingBox();

  assert.ok(bounds);
  const session = await page.context().newCDPSession(page);

  try {
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    const y = Math.max(100, bounds.y + 85);

    const x = bounds.x + bounds.width - 30;

    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (const distance of [35, 90, 155, 220, 275]) {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x - distance, y }],
      });
    }

    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForFunction(
      () => (document.getElementById("featured-work-list")?.scrollLeft ?? 0) > 100,
    );
  } finally {
    await session.detach();
  }
}
