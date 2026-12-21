import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";

const selector = "#workflow-handoff-cards [aria-current=true] .shopping-flow";

for (const engine of ["chromium", "webkit"] as const) {
  test(
    `${engine}: Shopping holds the unanswered question and empty basket`,
    { timeout: 60_000 },
    async () => {
      await assertDisposableApp(homepageUrl);
      await withBookingBrowser(
        engine,
        { phone: engine === "webkit", desktopHeight: 900, reducedMotion: "no-preference" },
        async (page) => {
          if (engine === "webkit") {
            await page.setViewportSize({ width: 320, height: 820 });
          }

          await page.goto(homepageUrl + "/services#workflow-handoffs");
          await page.locator("#workflow-handoff-cards").press("End");
          await page.waitForFunction(
            (scene: string) =>
              document.querySelector(scene)?.getAnimations()[0]?.playState === "running",
            selector,
          );

          const stage = page.locator(selector);

          const duration = await stage.evaluate((node: Element) => {
            const [clock] = node.getAnimations();

            clock.currentTime = 17_100;

            return clock.effect?.getTiming().duration;
          });

          assert.equal(duration, 22_200);
          const comparison = stage.locator('[data-view="decision"]');

          await comparison.waitFor({ state: "visible" });
          assert.equal(await comparison.locator("img").count(), 2);
          assert.match(await comparison.innerText(), /Will either pair keep my feet dry\?/);
          assert.equal(await stage.locator("input, form, a, button").count(), 0);

          await stage.evaluate((node: Element) => {
            node.getAnimations()[0].currentTime = 21_150;
          });
          const exit = stage.locator(".sa-exit");

          await exit.waitFor({ state: "visible" });
          assert.match(await exit.innerText(), /No purchase\s+0 items in basket/);
          assert.equal(await stage.locator(".sa-window").isVisible(), false);

          await stage.evaluate((node: Element) => {
            node.getAnimations()[0].currentTime = 21_700;
          });
          await page.waitForFunction((scene: string) => {
            const ending = document.querySelector(`${scene} .sa-exit`);

            return ending && getComputedStyle(ending).opacity === "1";
          }, selector);
        },
      );
    },
  );
}
