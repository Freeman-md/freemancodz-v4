import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";

test(
  "mobile WebKit: Business Operations hands off to the inert Shopping walkthrough",
  { timeout: 50_000 },
  async () => {
    await assertDisposableApp(homepageUrl);

    await withBookingBrowser(
      "webkit",
      {
        phone: true,
        desktopHeight: 900,
        reducedMotion: "reduce",
      },
      async (page) => {
        await page.setViewportSize({ width: 320, height: 820 });
        await page.goto(homepageUrl + "/services");

        const film = page.locator(".workflow-film");

        const stage = film.locator(".workflow-film-stage");

        const business = stage.locator("[data-shot]:not([hidden])");

        const centerStage = () =>
          stage.evaluate((node: HTMLElement) =>
            node.scrollIntoView({ block: "center", behavior: "instant" }),
          );

        await film.getByRole("button", { name: "Business operations", exact: true }).click();
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await centerStage();
        await film.getByRole("button", { name: "06 Move the case to review" }).click();
        await centerStage();
        await business
          .getByText("Review application", { exact: true })
          .waitFor({ state: "visible" });
        await film
          .getByText("Document confirmed. The application is ready for review.", { exact: true })
          .waitFor();
        await film
          .getByRole("heading", { name: "Here’s what that looks like for shopping assistance." })
          .waitFor();

        const shopping = stage.locator("[data-shot]:not([hidden])");

        assert.equal(
          await film.locator("[aria-current=step]").getAttribute("aria-label"),
          "01 Ask in store chat",
        );
        await film.getByRole("button", { name: "06 Complete checkout" }).focus();
        await page.keyboard.press("Enter");
        await centerStage();
        await shopping.getByText("Pay £82", { exact: true }).waitFor({ state: "visible" });
        await page.waitForFunction(() =>
          document.querySelector('[data-press-target="pay"][data-pressed]'),
        );
        await shopping.getByText("Order confirmed", { exact: true }).waitFor({ state: "visible" });
        await shopping.getByText("Paid", { exact: true }).waitFor({ state: "visible" });
        assert.equal(
          await shopping.getByText("Trail Trainer × 1", { exact: true }).isVisible(),
          true,
        );
        assert.equal(await shopping.getByText("Olive · UK 8", { exact: true }).isVisible(), true);
        assert.equal(await stage.locator("form, a, input, button").count(), 0);

        await film
          .getByText("Order confirmed. Trail Trainer, olive, UK 8. £82 paid.", { exact: true })
          .waitFor();
        await film.getByRole("button", { name: "Replay", exact: true }).click();
        assert.equal(await stage.getAttribute("data-story"), "shopping");
        assert.equal(
          await film.locator("[aria-current=step]").getAttribute("aria-label"),
          "01 Ask in store chat",
        );

        await page.emulateMedia({ reducedMotion: "reduce" });
        await film.getByRole("button", { name: "Pause", exact: true }).waitFor({ state: "hidden" });
        await film.getByRole("button", { name: "05 Add to basket" }).click();
        assert.equal(await shopping.getByText("1 item", { exact: true }).isVisible(), true);
        assert.equal(await shopping.getByText("Subtotal", { exact: true }).isVisible(), true);
        assert.equal(
          await stage.locator(".sw-flight:not([hidden]), .sw-pointer:not([hidden])").count(),
          0,
        );
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
      },
    );
  },
);
