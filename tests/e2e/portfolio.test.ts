import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { browserExecutables, homepageUrl, playwrightModule } from "./browser.config";

for (const engine of ["chromium", "webkit"] as const) {
  for (const phone of [false, true]) {
    test(
      `${engine} ${phone ? "phone" : "desktop"}: portfolio and Contact work after assistant retirement`,
      { timeout: 90_000 },
      async () => {
        await assertDisposableApp(homepageUrl);
        const browsers = await import(playwrightModule);

        const browser = await browsers[engine].launch({
          executablePath: browserExecutables[engine],
        });

        const context = await browser.newContext({
          viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: "reduce",
        });

        const page = await context.newPage();

        const errors: string[] = [];

        const retiredRequests: string[] = [];

        page.on("pageerror", (error: Error) => errors.push(error.message));
        page.on("request", (request: { url(): string }) => {
          if (/\/api\/(chat|workflow|internal\/workflow-runner)(?:[/?]|$)/.test(request.url())) {
            retiredRequests.push(request.url());
          }
        });
        try {
          await page.goto(homepageUrl);
          await page
            .getByRole("heading", { name: "From first click. To a job well done." })
            .waitFor();
          assert.equal(await page.getByRole("button", { name: "Open portfolio chat" }).count(), 0);
          assert.equal(await page.getByRole("button", { name: "Request services" }).count(), 0);
          assert.equal(await page.locator('[aria-label^="Questions about"]').count(), 0);
          for (const id of [
            "work",
            "experience",
            "services",
            "testimonials",
            "outside-engineering",
            "contact",
          ]) {
            assert.equal(await page.locator(`#${id}`).count(), 1, id);
          }

          const theme = page.getByRole("switch", { name: "Dark mode" });

          await theme.click();
          assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
          await page.reload();
          assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
          const stop = page.getByRole("button", { name: /2022.*2023.*Pay4Me/ });

          await stop.click();
          const detail = page.getByRole("dialog");

          await detail.getByRole("heading", { name: "Pay4Me", exact: true }).waitFor();
          await detail.getByRole("button", { name: "Close experience detail" }).click();
          await detail.waitFor({ state: "hidden" });
          assert.equal(
            await stop.evaluate((element: Element) => element === document.activeElement),
            true,
          );
          assert.equal(
            await page.getByRole("link", { name: "Contact Me", exact: true }).getAttribute("href"),
            "mailto:freemanmadudili@gmail.com",
          );

          await page.getByRole("link", { name: "View rest of work" }).click();
          await page.waitForURL("**/work");
          await page.getByRole("heading", { name: "/ SELECTED WORK" }).waitFor();
          assert.equal(await page.locator(".home-project").count(), 8);
          assert.equal(await page.getByText("Portfolio Assistant", { exact: true }).count(), 0);
          await page.getByRole("button", { name: "Explorations", exact: true }).click();
          await page.waitForFunction(
            () => document.querySelectorAll("#catalogue-results article").length === 3,
          );
          assert.equal(await page.locator(".home-project").count(), 3);
          await page.getByRole("button", { name: "Real projects", exact: true }).click();
          await page.waitForFunction(
            () => document.querySelectorAll("#catalogue-results article").length === 5,
          );
          assert.equal(await page.locator(".home-project").count(), 5);
          await page.getByRole("link", { name: "Read JPScents case study" }).click();
          await page.waitForURL("**/work/jpscents");
          await page.getByRole("heading", { name: "JPScents", level: 1, exact: true }).waitFor();
          await page.waitForFunction(() => document.title.startsWith("JPScents"));
          assert.match(await page.title(), /^JPScents/);
          assert.equal(
            await page.locator('head link[rel="canonical"][href$="/work/jpscents"]').count(),
            1,
          );
          await page.getByRole("heading", { name: "The outcome" }).waitFor();
          assert.equal(await page.locator(".case-questions").count(), 0);
          assert.deepEqual(retiredRequests, []);
          assert.deepEqual(errors, []);
          for (const path of [
            "/api/chat",
            "/api/workflow/approve",
            "/api/workflow/discard",
            "/api/internal/workflow-runner",
            "/work/portfolio-assistant",
          ]) {
            const response = await context.request.get(`${homepageUrl}${path}`);

            assert.equal(response.status(), 404, path);
            if (path.startsWith("/api/")) {
              assert.equal(
                (await context.request.post(`${homepageUrl}${path}`, { data: {} })).status(),
                404,
                path,
              );
            }
          }
        } finally {
          await context.close();
          await browser.close();
        }
      },
    );
  }
}

test(
  "existing homepage navigation and Work journeys remain functional",
  { timeout: 180_000 },
  async () => {
    await assertDisposableApp(homepageUrl);
    for (const file of ["./homepage.mjs", "./work.mjs"]) {
      await import(file);
    }
  },
);

test("an invalid study abroad invite has no video player", async () => {
  await assertDisposableApp(homepageUrl);
  const response = await fetch(`${homepageUrl}/workflows/study-abroad?uuid=invalid-invite`);

  assert.equal(response.status, 404);
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  const html = await response.text();

  assert.match(html, /This walkthrough link wasn’t found/);
  assert.doesNotMatch(html, /<video\b/i);
});

const shoppingPath = "/services/shopping-assistant";

const shoppingTitle = "A shopping assistant for your online store.";

const shoppingMediaPath =
  "https://qemzlk2cly0enwgj.public.blob.vercel-storage.com/shopping-assistant/current";

type FixtureRoute = {
  request(): { method(): string; headers(): Record<string, string>; url(): string };
  continue(options?: { headers: Record<string, string> }): Promise<void>;
  fetch(options: { headers: Record<string, string>; maxRedirects: number }): Promise<unknown>;
  fulfill(
    options:
      | {
          body?: Buffer | string;
          status?: number;
          contentType?: string;
          headers?: Record<string, string>;
        }
      | { response: unknown },
  ): Promise<void>;
  abort(): Promise<void>;
};

function bookingFixtureControl() {
  const target = new URL("/control", process.env.STUDY_ABROAD_FIXTURE_ORIGIN);

  assert.equal(target.hostname, "127.0.0.1");

  return target;
}

async function setShoppingFixture(body: object) {
  const response = await fetch(bookingFixtureControl(), {
    method: "POST",
    body: JSON.stringify(body),
  });

  assert.equal(response.status, 200);
}

for (const engine of ["chromium", "webkit"] as const) {
  test(
    `${engine}: service layout and Shopping Assistant booking`,
    { timeout: 90_000 },
    async () => {
      await assertDisposableApp(homepageUrl);
      await setShoppingFixture({ reset: true });
      const browsers = await import(playwrightModule);

      const clipBytes = await readFile(new URL("./fixtures/portfolio-clip.webm", import.meta.url));

      const browser = await browsers[engine].launch({ executablePath: browserExecutables[engine] });

      try {
        for (const [width, height] of [
          [1440, 900],
          [390, 844],
          [320, 720],
          [844, 390],
        ]) {
          const page = await browser.newPage({
            viewport: { width, height },
            isMobile: width < 700,
            hasTouch: width < 700,
            reducedMotion: "reduce",
          });

          let mediaPublished = false;

          let breakPlayback = false;

          let videoReads = 0;

          await page.route(`${shoppingMediaPath}/**`, (route: FixtureRoute) => {
            const request = route.request();

            const headers = { "access-control-allow-origin": "*" };

            const name = new URL(request.url()).pathname.split("/").at(-1);

            if (!mediaPublished) {
              return route.fulfill({ status: 404, headers });
            }

            if (name === "walkthrough.mp4") {
              if (request.method() === "HEAD") {
                return route.fulfill({ contentType: "video/webm", headers });
              }

              videoReads++;

              return breakPlayback
                ? route.abort()
                : route.fulfill({
                    body: clipBytes,
                    contentType: "video/webm",
                    headers,
                  });
            }

            if (name === "captions.vtt") {
              return route.fulfill({
                body: "WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nFixture shopper question.\n",
                contentType: "text/vtt",
                headers,
              });
            }

            return route.fulfill({
              body: Buffer.from(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=",
                "base64",
              ),
              contentType: "image/png",
              headers,
            });
          });

          try {
            await page.goto(homepageUrl);
            const home = await page.locator(".home-work .home-project-grid").boundingBox();

            const automation = page.getByRole("article").filter({
              has: page.getByRole("heading", { name: "Automation + AI", exact: true }),
            });

            await page.goto(`${homepageUrl}/work`);
            const work = await page.locator("#catalogue-results").boundingBox();

            await page.goto(
              `${homepageUrl}/workflows/study-abroad?uuid=${process.env.STUDY_ABROAD_FIXTURE_INVITE}`,
            );
            const study = await page.getByRole("heading", { level: 1 }).boundingBox();

            const studyNav = await page.locator(".site-nav").boundingBox();

            assert.ok(home && work && study && studyNav);
            assert.ok(study.y - studyNav.y - studyNav.height >= (width === 1440 ? 47 : 31));
            assert.ok(Math.abs(home.x - work.x) <= 1 && Math.abs(study.x - work.x) <= 1);
            if (width === 1440) {
              await page.goto(homepageUrl);
              await automation
                .getByRole("link", { name: "See the shopping assistant pilot" })
                .click();
              await page.waitForURL(`**${shoppingPath}`);
              assert.match(
                await (await page.request.get(`${homepageUrl}/sitemap.xml`)).text(),
                /<loc>https?:\/\/[^<]+\/services\/shopping-assistant<\/loc>/,
              );
            } else {
              assert.equal((await page.goto(`${homepageUrl}${shoppingPath}`))?.status(), 200);
            }

            const intro = page.getByRole("heading", { name: shoppingTitle, level: 1 });

            const clip = page.getByLabel("Shopping assistant demo");

            await intro.waitFor();
            assert.equal(
              await page.locator(`link[rel="canonical"][href$="${shoppingPath}"]`).count(),
              1,
            );
            assert.equal(
              await page.locator('meta[property="og:title"]').getAttribute("content"),
              shoppingTitle,
            );
            assert.equal(await page.getByText("Demo transcript").isVisible(), true);
            assert.equal(await page.getByText("Video coming soon").isVisible(), true);
            assert.equal(await clip.count(), 0);

            const [heading, frame, header] = await Promise.all([
              intro.boundingBox(),
              page.locator(".service-video").boundingBox(),
              page.locator(".site-nav").boundingBox(),
            ]);

            assert.ok(heading && frame && header && home);
            assert.ok(heading.y - header.y - header.height >= (width === 1440 ? 47 : 31));
            assert.ok(frame.y > heading.y + heading.height);
            assert.ok(Math.abs(home.x - frame.x) <= 1);
            assert.ok(Math.abs(home.width - frame.width) <= 1);

            await page.keyboard.press("Tab");
            await page.getByRole("link", { name: "Watch the demo" }).focus();
            assert.equal(
              await page
                .getByRole("link", { name: "Watch the demo" })
                .evaluate((link: Element) => link.matches(":focus-visible")),
              true,
            );
            assert.ok(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            );
            const theme = await page.locator("html").getAttribute("data-theme");

            await page.getByRole("switch", { name: "Dark mode" }).click();
            assert.notEqual(await page.locator("html").getAttribute("data-theme"), theme);

            if (width !== 1440 && width !== 390) {
              continue;
            }

            if ((engine === "chromium") !== (width === 1440)) {
              continue;
            }

            await setShoppingFixture({ reset: true });
            await page.getByRole("button", { name: "Continue to booking" }).click();
            await page
              .getByText("Booking is unavailable. Please try again later or email Freeman.")
              .waitFor();
            assert.deepEqual((await (await fetch(bookingFixtureControl())).json()).writes, []);
            mediaPublished = engine === "chromium";
            await page.reload();

            let allowFixtureIp = true;

            await page.route(`${homepageUrl}${shoppingPath}`, async (route: FixtureRoute) => {
              if (route.request().method() !== "POST") {
                return route.continue();
              }

              const response = await route.fetch({
                maxRedirects: 0,
                headers: {
                  ...route.request().headers(),
                  origin: `https://${new URL(homepageUrl).host}`,
                  "x-vercel-forwarded-for": allowFixtureIp
                    ? engine === "chromium"
                      ? "192.0.2.12"
                      : "192.0.2.13"
                    : "",
                },
              });

              return route.fulfill({ response });
            });

            const booking = page.getByRole("region", { name: "Book a pilot walkthrough" });

            assert.equal(await booking.count(), 0);
            if (engine === "chromium") {
              await clip.waitFor();
              assert.equal(await clip.getAttribute("poster"), `${shoppingMediaPath}/poster.png`);
              assert.equal(videoReads, 0);
              await clip.evaluate((video: HTMLVideoElement) => {
                video.textTracks[0].mode = "showing";

                return video.play();
              });
              await page.waitForFunction(
                () => document.querySelector("video")?.textTracks[0].cues?.length === 1,
              );
              await page.waitForFunction(() => document.querySelector("video")?.ended);
            } else {
              await page.getByText("Video coming soon").waitFor();
              await page.getByRole("button", { name: "Continue to booking" }).click();
            }

            const slots = booking.locator("[data-booking-slot]");

            await slots
              .first()
              .waitFor({ timeout: 8_000 })
              .catch(async () => {
                assert.fail((await booking.innerText()).slice(0, 400));
              });
            const chosen = await slots.first().getAttribute("data-booking-slot");

            assert.ok(chosen);
            await slots.first().click();
            await booking.getByRole("button", { name: "Book it" }).click();
            const confirm = booking.getByRole("button", { name: "Confirm booking" });

            await confirm.click();
            await booking.getByText("Enter your name.").waitFor();
            await booking.getByText("Enter your email address.").waitFor();
            assert.equal(await booking.getByLabel("Note").count(), 0);
            await booking.getByLabel("Name").fill("Test <Shopper> & Team");
            await booking.getByLabel("Email").fill(`${engine}@example.test`);
            if (engine === "chromium") {
              await setShoppingFixture({
                busy: [
                  { start: chosen, end: new Date(Date.parse(chosen) + 30 * 60_000).toISOString() },
                ],
              });
              await confirm.click();
              await booking
                .getByText("That time is no longer available. Choose another slot.")
                .waitFor();
              await slots.first().click();
              await booking.getByRole("button", { name: "Book it" }).click();
              assert.equal(await booking.getByLabel("Name").inputValue(), "Test <Shopper> & Team");
              assert.equal(await booking.getByLabel("Email").inputValue(), "chromium@example.test");
            }

            if (engine === "webkit") {
              await setShoppingFixture({ loseCalendarAcknowledgement: true });
            } else {
              await setShoppingFixture({
                meetReady: false,
                meetReadsRemaining: 2,
                guestVersionConflict: true,
              });
            }

            await confirm.click();
            if (engine === "webkit") {
              const retry = booking.getByRole("button", { name: "Retry booking" });

              await retry.waitFor();
              allowFixtureIp = false;
              await retry.click();
              await booking
                .getByText("Booking is unavailable. Please try again later or email Freeman.")
                .waitFor();
              assert.ok(await retry.isEnabled());
              assert.ok(
                await booking
                  .getByRole("button", { name: "Back", exact: true })
                  .last()
                  .isDisabled(),
              );
              allowFixtureIp = true;
              await retry.click();
            }

            await booking.getByRole("heading", { name: "Call confirmed" }).waitFor();
            const recorded = await (await fetch(bookingFixtureControl())).json();

            assert.deepEqual(recorded.writes, ["create", "invite"]);
            assert.equal(recorded.invitePreconditions, engine === "chromium" ? 1 : 0);
            assert.equal(
              await booking.getByRole("button", { name: "Retry invitation" }).count(),
              0,
            );
            assert.equal(recorded.events.length, 1);
            assert.equal(recorded.events[0].visibility, "private");
            assert.match(recorded.events[0].description, /Test &lt;Shopper&gt; &amp; Team/);
            assert.deepEqual(recorded.events[0].attendees, [{ email: `${engine}@example.test` }]);
            assert.equal(recorded.airtableRequests, 0);
            assert.deepEqual(recorded.calls, []);

            if (engine === "chromium") {
              breakPlayback = true;
              await page.reload();
              await clip.waitFor();
              await clip.evaluate((video: HTMLVideoElement) => void video.play().catch(() => {}));
              await page.getByText("The video is unavailable.").waitFor();
              assert.equal(
                await page.getByRole("button", { name: "Continue to booking" }).isVisible(),
                true,
              );
            }
          } finally {
            await page.close();
          }
        }
      } finally {
        await browser.close();
      }
    },
  );
}
