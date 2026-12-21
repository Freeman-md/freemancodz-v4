import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { withBookingBrowser, type BookingPage } from "./booking-browser";
import { homepageUrl } from "./browser.config";

const selector = "#enquiry-processing-walkthrough";

const answers = [
  "Hi, do you have any availability this week?",
  "Needs reply",
  "Open tracker row",
  "Thursday · 2:00 pm",
  "Ready for review",
  "Await Sam’s reply",
];

async function readProgress(page: BookingPage) {
  return page
    .locator(`${selector} [aria-current="step"] .walkthrough-ring-progress`)
    .evaluate((button: HTMLElement) =>
      Number.parseFloat(button.getAttribute("stroke-dasharray") ?? "0"),
    );
}

for (const engine of ["chromium", "webkit"] as const) {
  test(
    `${engine}: Enquiry walkthrough plays in view, settles, and supports manual navigation`,
    { timeout: 60_000 },
    async () => {
      await assertDisposableApp(homepageUrl);

      await withBookingBrowser(
        engine,
        {
          phone: engine === "webkit",
          desktopHeight: 900,
          reducedMotion: "no-preference",
        },
        async (page) => {
          await page.setViewportSize({ width: engine === "webkit" ? 320 : 1024, height: 820 });
          await page.goto(homepageUrl + "/services");

          const section = page.locator(selector);

          const stage = section.locator(".ea-stage");

          const scene = stage.locator("[data-shot]:visible");

          const replay = section.getByRole("button", { name: "Replay", exact: true });

          assert.ok(await page.locator(".services-workflow-transition + " + selector).count());

          const closing = page.locator(`${selector} + #services-closing-cta`);

          assert.ok(await closing.locator('a[href="/services/assessment/book"]').count());
          const footer = page.locator(
            "main:has(> #services-closing-cta:last-child) + #services-footer",
          );

          assert.equal(await footer.count(), 1);
          await stage.scrollIntoViewIfNeeded();
          await page.waitForFunction((target: string) => {
            const step = document.querySelector(
              `${target} [aria-current="step"] .walkthrough-ring-progress`,
            );

            return step && Number.parseFloat(step.getAttribute("stroke-dasharray") ?? "0") > 0.08;
          }, selector);
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(220);

          const suspended = await readProgress(page);

          await page.waitForTimeout(330);
          assert.equal(await readProgress(page), suspended);
          await stage.scrollIntoViewIfNeeded();
          await page.waitForFunction(
            ({ target, last }: { target: string; last: number }) => {
              const step = document.querySelector(
                `${target} [aria-current="step"] .walkthrough-ring-progress`,
              );

              return step && Number.parseFloat(step.getAttribute("stroke-dasharray") ?? "0") > last;
            },
            { target: selector, last: suspended },
          );

          const sendAndUpdate = section.getByRole("button", { name: "06 Send and update" });

          await sendAndUpdate.focus();
          await page.keyboard.press("Enter");
          await scene.getByText("Available", { exact: true }).waitFor({ state: "visible" });
          assert.equal(
            await scene.getByText("Sent", { exact: true }).filter({ visible: true }).count(),
            0,
          );
          await scene.getByText("Await Sam’s reply", { exact: true }).waitFor({ state: "visible" });
          await section
            .getByText("Enquiry replied. Next action is to await Sam’s reply.", { exact: true })
            .waitFor();
          assert.equal(await sendAndUpdate.getAttribute("aria-current"), "step");
          await replay.click();
          await scene.getByText(answers[0], { exact: true }).waitFor({ state: "visible" });
          assert.equal(
            await section.getByRole("button", { name: "01 Receive" }).getAttribute("aria-current"),
            "step",
          );

          await sendAndUpdate.click();
          await section
            .getByText("Enquiry replied. Next action is to await Sam’s reply.", { exact: true })
            .waitFor();
          await page.waitForTimeout(1800);
          assert.equal(await stage.getAttribute("data-story"), "enquiry");
          assert.equal(
            await scene.getByText("Await Sam’s reply", { exact: true }).isVisible(),
            true,
          );

          const operations = section.locator('[data-story="business"]');

          await operations.waitFor();
          await section
            .getByRole("heading", { name: "Here’s what that looks like for business operations." })
            .waitFor();
          assert.equal(
            await section.getByText("Study-abroad agency", { exact: true }).isVisible(),
            true,
          );
          await section.getByRole("button", { name: "01 Receive the document" }).waitFor();
          assert.equal(
            await section.locator("[aria-current=step]").getAttribute("aria-label"),
            "01 Receive the document",
          );
          await section.getByRole("button", { name: "06 Move the case to review" }).click();
          await operations.locator("[data-confirm]").waitFor({ state: "visible" });
          await operations
            .getByText("Ready for review", { exact: true })
            .waitFor({ state: "visible" });
          await operations
            .getByText("Review application", { exact: true })
            .waitFor({ state: "visible" });
          assert.equal(
            await operations
              .getByText("Received", { exact: true })
              .filter({ visible: true })
              .count(),
            1,
          );

          await page.emulateMedia({ reducedMotion: "reduce" });
          await section
            .getByRole("button", { name: "Pause", exact: true })
            .waitFor({ state: "hidden" });

          const steps = section.locator(".walkthrough-step");

          await section.getByRole("button", { name: "02 Match the application" }).click();
          assert.equal(
            await operations
              .getByText("Waiting for document", { exact: true })
              .filter({ visible: true })
              .count(),
            1,
          );
          assert.equal(
            await operations
              .getByText("Missing", { exact: true })
              .filter({ visible: true })
              .count(),
            1,
          );
          await section.getByRole("button", { name: "Enquiry processing", exact: true }).click();
          await stage.waitFor();

          for (const [index, answer] of answers.entries()) {
            await steps.nth(index).click();
            await scene.getByText(answer, { exact: true }).waitFor({ state: "visible" });
            assert.equal(
              await stage
                .locator(".workflow-film-pointer, .workflow-film-flight")
                .filter({ visible: true })
                .count(),
              0,
            );
          }

          assert.equal(await scene.getByText("Replied", { exact: true }).isVisible(), true);
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth),
            engine === "webkit" ? 320 : 1024,
          );
        },
      );
    },
  );
}
