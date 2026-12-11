import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { browserExecutables, homepageUrl, playwrightModule } from "./browser.config";

function fixtureControl() {
  const fixture = new URL("/control", process.env.STUDY_ABROAD_FIXTURE_ORIGIN);

  assert.equal(fixture.hostname, "127.0.0.1");

  return fixture;
}

async function configureFixture(body: object) {
  const result = await fetch(fixtureControl(), { method: "POST", body: JSON.stringify(body) });

  assert.equal(result.status, 200);
}

for (const engine of ["chromium", "webkit"] as const) {
  for (const phone of [false, true]) {
    test(
      `${engine} ${phone ? "phone" : "desktop"}: book after the Study Abroad walkthrough`,
      {
        timeout: 90_000,
      },
      async () => {
        await assertDisposableApp(homepageUrl);
        await configureFixture({ reset: true });

        const browsers = await import(playwrightModule);

        const browser = await browsers[engine].launch({
          executablePath: browserExecutables[engine],
        });

        try {
          const page = await browser.newPage({
            viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
            isMobile: phone,
            hasTouch: phone,
            reducedMotion: phone && engine === "webkit" ? "reduce" : "no-preference",
          });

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

          const booking = page.getByRole("region", {
            name: "Book a call about your admissions workflow",
          });

          const grid = booking.getByRole("region", { name: "Weekly available times" });

          const slots = grid.locator("[data-booking-slot]");

          const player = page.locator("video");

          const stepFrame = booking.locator(".booking-step-shell");

          await page.goto(`${homepageUrl}/work`);
          const workContent = await page.locator("#catalogue-results").boundingBox();

          await page.getByRole("switch", { name: "Dark mode" }).click();
          await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
          const invalid = await page.goto(
            `${homepageUrl}/workflows/study-abroad?uuid=invalid-invite`,
          );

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
                captions: Boolean(
                  video.querySelector('track[kind="captions"][srclang="en"][default]'),
                ),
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
              await grid.evaluate(
                (element: HTMLElement) => element.scrollWidth > element.clientWidth,
              ),
              true,
            );
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
              true,
            );
          }

          const firstSlot: string | null = await slots.first().getAttribute("data-booking-slot");

          const frameHeight = await stepFrame.evaluate(
            (element: HTMLElement) => element.offsetHeight,
          );

          assert.ok(frameHeight);
          assert.ok(firstSlot);
          await slots.first().click();
          assert.equal(await slots.first().getAttribute("aria-pressed"), "true");
          await booking.getByRole("button", { name: "Clear" }).click();
          assert.equal(await slots.first().getAttribute("aria-pressed"), "false");
          assert.equal(
            await slots
              .first()
              .evaluate((element: HTMLElement) => element === document.activeElement),
            true,
          );
          await slots.first().click();
          await booking.getByRole("button", { name: "Book it" }).click();
          await booking.getByRole("form", { name: "Your details" }).waitFor();
          assert.equal(
            await stepFrame.evaluate((element: HTMLElement) => element.offsetHeight),
            frameHeight,
          );
          const name = booking.getByLabel("Name");

          const email = booking.getByLabel("Email");

          const confirm = booking.getByRole("button", { name: "Confirm booking" });

          assert.equal(await name.inputValue(), "");
          assert.equal(await email.inputValue(), "");
          await confirm.click();
          await booking.getByRole("alert").filter({ hasText: "Enter your name." }).waitFor();
          await booking
            .getByRole("alert")
            .filter({ hasText: "Enter your email address." })
            .waitFor();
          assert.equal(
            await name.evaluate((element: HTMLElement) => element === document.activeElement),
            true,
          );
          await name.fill("Booking Fixture");
          await email.fill("invalid");
          await confirm.click();
          await booking
            .getByRole("alert")
            .filter({ hasText: "Enter a valid email address." })
            .waitFor();
          assert.equal(
            await email.evaluate((element: HTMLElement) => element === document.activeElement),
            true,
          );
          const beforeBooking = await (await fetch(fixtureControl())).json();

          assert.deepEqual(beforeBooking.writes, []);
          await email.fill("visitor@example.test");
          if (!phone) {
            await booking.getByLabel("Note").fill("Discuss document intake");
          }

          await booking.getByRole("button", { name: "Back" }).click();
          await grid.waitFor();
          await booking.getByRole("button", { name: "Book it" }).click();
          assert.equal(await email.inputValue(), "visitor@example.test");

          await configureFixture({
            busy: [
              {
                start: firstSlot,
                end: new Date(Date.parse(firstSlot) + 30 * 60_000).toISOString(),
              },
            ],
            meetReady: false,
            meetReadsRemaining: phone ? 0 : 3,
            loseAirtableAcknowledgement: engine === "webkit" && phone,
          });
          await confirm.click();
          await booking
            .getByRole("alert")
            .filter({ hasText: "That time is no longer available" })
            .waitFor();
          await slots.first().waitFor();
          assert.equal(await grid.locator(`[data-booking-slot="${firstSlot}"]`).count(), 0);

          const replacement: string | null = await slots.first().getAttribute("data-booking-slot");

          assert.ok(replacement);
          await slots.first().click();
          await booking.getByRole("button", { name: "Book it" }).click();
          assert.equal(await name.inputValue(), "Booking Fixture");
          assert.equal(await email.inputValue(), "visitor@example.test");
          await confirm.click();

          if (phone) {
            await booking.getByRole("heading", { name: "Booked · invitation pending" }).waitFor();
            await configureFixture({ meetReady: true });
            await booking.getByRole("button", { name: "Retry invitation" }).click();
          }

          await booking.getByRole("heading", { name: "Call confirmed" }).waitFor();
          assert.equal(await booking.getByRole("button", { name: "Retry invitation" }).count(), 0);
          assert.equal(
            await stepFrame.evaluate((element: HTMLElement) => element.offsetHeight),
            frameHeight,
          );
          const recorded = await (await fetch(fixtureControl())).json();

          assert.deepEqual(recorded.writes, ["create", "save", "invite"]);
          assert.equal(recorded.events.length, 1);
          assert.deepEqual(recorded.events[0].attendees, [{ email: "visitor@example.test" }]);
          assert.deepEqual(recorded.calls, [
            {
              "Calendar Event ID": recorded.events[0].id,
              Prospect: ["recBookingFixture"],
              "Starts At": replacement,
              Name: "Booking Fixture",
              Email: "visitor@example.test",
              Note: phone ? "" : "Discuss document intake",
            },
          ]);

          await finishWalkthrough();
          assert.equal(await grid.locator(`[data-booking-slot="${replacement}"]`).count(), 0);
        } finally {
          await browser.close();
        }
      },
    );
  }
}
