import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { type BookingPage, withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";

const railSelector = "#workflow-handoff-cards";

const enquirySelector = `${railSelector} [aria-current=true] .enquiry-flow`;

async function waitForHandoffAnchor(page: BookingPage) {
  await page.waitForFunction(() => {
    const header = document.querySelector(".site-header")?.getBoundingClientRect();

    const section = document.getElementById("workflow-handoffs")?.getBoundingClientRect();

    return (
      location.hash === "#workflow-handoffs" &&
      scrollY > 0 &&
      header &&
      section &&
      section.top >= header.bottom &&
      section.top <= header.bottom + 32
    );
  });
}

async function waitForScenario(page: BookingPage, title: string) {
  await page.waitForFunction(
    ({ rail, title }: { rail: string; title: string }) =>
      document.querySelector(`${rail} [aria-current=true] .handoff-caption h3`)?.textContent ===
      title,
    { rail: railSelector, title },
  );
}

async function finishCurrentPass(page: BookingPage) {
  await page.waitForFunction((rail: string) => {
    const clock = document.querySelector(
      `${rail} [aria-current=true] :is(.enquiry-flow, .operations-flow, .shopping-flow)`,
    );

    const animation = clock?.getAnimations().find((item) => item.playState === "running");

    if (!animation) {
      return false;
    }

    animation.finish();

    return true;
  }, railSelector);
}

async function checkEnquiryPass(page: BookingPage) {
  const enquiry = page.locator(enquirySelector);

  await page.waitForFunction(
    (selector: string) =>
      document.querySelector(selector)?.getAnimations()[0]?.playState === "running",
    enquirySelector,
  );
  await enquiry.evaluate((stage: Element) => {
    const [clock] = stage.getAnimations();

    if (clock.effect?.getTiming().duration !== 12_290) {
      throw new Error("Unexpected enquiry duration");
    }

    clock.currentTime = 10_400;
  });
  await page.waitForFunction((selector: string) => {
    const stage = document.querySelector(selector);

    const pending = [...(stage?.querySelectorAll(".flow-actions li") ?? [])];

    return (
      (stage?.querySelector(".flow-tuesday") as HTMLElement | null)?.style.opacity === "1" &&
      pending.length === 3 &&
      pending.every((action) => (action as HTMLElement).style.opacity === "1")
    );
  }, enquirySelector);
  assert.equal(await enquiry.locator("input, textarea, form, button").count(), 0);
  await enquiry.evaluate((stage: Element) => {
    stage.getAnimations()[0].currentTime = 11_600;
  });
  await page.waitForFunction((selector: string) => {
    const stage = document.querySelector(selector);

    const actions = [...(stage?.querySelectorAll<HTMLElement>(".flow-actions li") ?? [])];

    return (
      actions.length === 3 &&
      actions.every((task) => task.style.opacity === "1") &&
      stage?.querySelector<HTMLElement>(".flow-entry")?.style.opacity === "1"
    );
  }, enquirySelector);
  await waitForScenario(page, "Enquiry processing");
}

async function checkOperationsPass(page: BookingPage) {
  const selector = `${railSelector} [aria-current=true] .operations-flow`;

  await page.waitForFunction(
    (scene: string) => document.querySelector(scene)?.getAnimations()[0]?.playState === "running",
    selector,
  );

  const duration = await page.locator(selector).evaluate((stage: Element) => {
    const [clock] = stage.getAnimations();

    clock.currentTime = 13_000;

    return clock.effect?.getTiming().duration;
  });

  assert.equal(duration, 43_700);
  await page.waitForFunction((scene: string) => {
    const frame = document.querySelector(`${scene} .bo-frame[data-active]`);

    return ["Waiting for document", "Missing", "On hold"].every((status) =>
      frame?.textContent?.includes(status),
    );
  }, selector);
  await page.locator(selector).evaluate((stage: Element) => {
    stage.getAnimations()[0].currentTime = 42_400;
  });
  await page.locator(`${selector} [data-case="cake"][data-frame="6"][data-active]`).waitFor({
    state: "visible",
  });
}

for (const engine of ["chromium", "webkit"] as const) {
  test(
    `${engine}: handoff scenes reverse and allow manual, still browsing`,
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
          await waitForHandoffAnchor(page);
          const rail = page.locator(railSelector);

          await waitForScenario(page, "Enquiry processing");
          await checkEnquiryPass(page);

          for (const title of [
            "Business Operations",
            "Shopping assistance",
            "Business Operations",
            "Enquiry processing",
          ]) {
            await finishCurrentPass(page);
            await waitForScenario(page, title);
            if (title === "Business Operations") {
              await checkOperationsPass(page);
            }
          }

          await rail.press("End");
          await waitForScenario(page, "Shopping assistance");
          assert.equal(await page.locator("#workflow-handoffs button").count(), 2);
          await rail.press("Space");
          await page.waitForFunction(
            (selector: string) =>
              document
                .querySelector(`${selector} [aria-current=true] .shopping-flow`)
                ?.getAnimations()[0]?.playState === "paused",
            railSelector,
          );
          await rail.press("Space");
          await page.emulateMedia({ reducedMotion: "reduce" });
          await page.locator(".handoff-frame[data-animate]").waitFor({ state: "detached" });
          await rail.press("Home");
          await waitForScenario(page, "Enquiry processing");
          assert.equal(await page.locator(`${enquirySelector} .flow-form-layer`).count(), 0);
          assert.equal(await page.locator(`${enquirySelector} .flow-actions li`).count(), 3);

          await page.emulateMedia({ reducedMotion: "no-preference" });
          await page.goto(homepageUrl + "/services");
          await page.getByRole("link", { name: "Scroll", exact: true }).click();
          await waitForHandoffAnchor(page);
          await waitForScenario(page, "Enquiry processing");
        },
      );
    },
  );
}
