import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";

const selector = "#workflow-costs";

const groups = [
  ["Enquiries", ["Delay", "Customer satisfaction", "Lower conversion"]],
  ["Operations", ["Slower handoffs", "Costly rework", "Scheduling conflicts"]],
  ["Shopping", ["Poor shopping experience", "Fewer sales", "Lower revenue"]],
  ["Enquiries", ["Delay", "Customer satisfaction", "Lower conversion"]],
] as const;

for (const engine of ["chromium", "webkit"] as const) {
  test(
    `${engine}: consequence groups cycle in stable slots and stay selectable with reduced motion`,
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

          await page.goto(homepageUrl + "/services");
          const section = page.locator(selector);

          const deck = section.locator("#workflow-cost-results");

          await deck.scrollIntoViewIfNeeded();
          await section.locator(".workflow-cost-grid").waitFor({ state: "visible" });

          const dimensions = () =>
            deck
              .locator("li")
              .evaluateAll((items: HTMLElement[]) =>
                items.map(({ offsetLeft, offsetTop, offsetWidth, offsetHeight }) => [
                  offsetLeft,
                  offsetTop,
                  offsetWidth,
                  offsetHeight,
                ]),
              );

          const initial = await dimensions();

          for (const [name, titles] of groups) {
            const list = section.getByRole("list", { name: `${name} consequences` });

            await list.waitFor({ state: "visible" });
            assert.deepEqual(await list.locator("h3").allTextContents(), titles);
            assert.deepEqual(await dimensions(), initial);
            await list.and(section.locator("[data-holding]")).waitFor({ state: "visible" });
            assert.equal(
              await list.evaluate(
                (node: Element) => node.getAnimations()[0].effect?.getTiming().duration,
              ),
              2_500,
            );
          }

          const shopping = section.getByRole("button", { name: "Shopping", exact: true });

          await shopping.focus();
          await section
            .getByRole("list", { name: "Enquiries consequences" })
            .evaluate((node: Element) => {
              node.getAnimations()[0].currentTime = 2_400;
            });
          await shopping.press("Enter");
          const chosen = section.getByRole("list", { name: "Shopping consequences" });

          await chosen.and(section.locator("[data-holding]")).waitFor({ state: "visible" });
          assert.equal(
            await chosen.evaluate((node: Element) => node.getAnimations()[0].playState),
            "paused",
          );

          await page.emulateMedia({ reducedMotion: "reduce" });
          await section.getByRole("button", { name: "Operations", exact: true }).click();
          const still = section.getByRole("list", { name: "Operations consequences" });

          assert.deepEqual(await still.locator("h3").allTextContents(), groups[1][1]);
          assert.equal(
            await still.evaluate((node: Element) => node.getAnimations({ subtree: true }).length),
            0,
          );
        },
      );
    },
  );
}
