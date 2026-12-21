import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";

for (const engine of ["chromium", "webkit"] as const) {
  test(`${engine}: retired archive redirects to current Services`, async () => {
    await assertDisposableApp(homepageUrl);
    await withBookingBrowser(
      engine,
      { phone: engine === "webkit", desktopHeight: 900, reducedMotion: "reduce" },
      async (page) => {
        const response = await page.goto(
          `${homepageUrl}/services-old?ref=bookmark#outreach-toolkit`,
        );

        const previous = response?.request().redirectedFrom();

        assert.ok(previous);
        assert.equal((await previous.response())?.status(), 308);
        assert.equal(previous.redirectedFrom(), null);
        assert.equal(new URL(page.url()).pathname, "/services");
        assert.equal(await page.locator(".outreach-toolkit-form").count(), 0);
        assert.equal(await page.locator('a[href*="/services-old"]').count(), 0);
        await page
          .locator("#services-closing-cta")
          .getByRole("link", { name: "Book a free review" })
          .waitFor();
        await page.goto(homepageUrl);
        assert.equal(await page.locator('a[href*="/services-old"]').count(), 0);
      },
    );
  });
}
