import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";

const selector = "#services-offer-introduction";

const headline =
  "I build reliable workflows around the tools you already use to reduce manual handoffs and save you time and money.";

const flows = [
  ["study", "Under review"],
  ["shopping", "Match in chat"],
  ["enquiry", "Ready to triage"],
  ["scheduling", "Invite sent"],
] as const;

for (const engine of ["chromium", "webkit"] as const) {
  test(
    `${engine}: the Services offer holds the statement and four settled workflow illustrations`,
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

          assert.equal(await page.locator(`#workflow-costs + ${selector}`).count(), 1);
          const heading = section.locator("#services-offer-title");

          const visibleFlows = engine === "webkit" ? [flows[2], flows[0]] : flows;

          await page.waitForFunction(
            ({ target, count }: { target: string; count: number }) => {
              const diagrams = [...document.querySelectorAll<HTMLElement>(target + " .offer-flow")];

              return (
                diagrams.length === count &&
                diagrams.every((diagram) => diagram.style.opacity !== "")
              );
            },
            { target: selector, count: visibleFlows.length },
          );

          assert.equal(await heading.textContent(), headline);
          await heading.scrollIntoViewIfNeeded();
          await page.waitForFunction((target: string) => {
            const words = [
              ...document.querySelectorAll<HTMLElement>(target + " [data-offer-word]"),
            ];

            return (
              words.length > 0 && words.every((word) => getComputedStyle(word).clipPath === "none")
            );
          }, selector);

          assert.equal(await section.locator(".offer-flow").count(), visibleFlows.length);
          for (const [name, label] of visibleFlows) {
            const flow = section.locator(`.offer-${name}`);

            await flow.scrollIntoViewIfNeeded();
            await page.waitForFunction((target: string) => {
              const outcome = document.querySelector(target);

              return (
                outcome &&
                getComputedStyle(outcome).opacity === "1" &&
                getComputedStyle(outcome).visibility === "visible"
              );
            }, `${selector} .offer-${name} .offer-outcome`);
            assert.equal((await flow.locator(".offer-outcome").textContent()).trim(), label);
          }

          await page.emulateMedia({ reducedMotion: "reduce" });
          await page.waitForFunction((target: string) => {
            const content = document.querySelector(target);

            return (
              content &&
              [...content.querySelectorAll(".offer-outcome, [data-headline-beat]")].every(
                (item) =>
                  getComputedStyle(item).opacity === "1" &&
                  getComputedStyle(item).visibility === "visible",
              )
            );
          }, selector);
          assert.equal(await section.locator(".offer-flight:not([hidden])").count(), 0);
        },
      );
    },
  );
}
