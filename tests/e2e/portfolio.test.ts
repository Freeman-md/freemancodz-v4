import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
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
          for (const id of ["work", "experience", "how", "testimonials", "faq", "contact"]) {
            assert.equal(await page.locator(`#${id}`).count(), 1, id);
          }

          const theme = page.getByRole("switch", { name: "Dark mode" });

          await theme.click();
          assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
          await page.reload();
          assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
          await page.getByRole("link", { name: "Experience", exact: true }).click();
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
            await page
              .getByRole("link", { name: "Contact Freeman Madudili", exact: true })
              .getAttribute("href"),
            "mailto:freemanmadudili@gmail.com",
          );

          const featured = page.getByRole("link", {
            name: "Read case study about JPScents checkout",
          });

          assert.equal(await featured.getAttribute("href"), "/work/jpscents");
          const portfolio = page.getByRole("link", { name: "Browse case studies" }).first();

          assert.equal(await portfolio.getAttribute("href"), "/work");
          assert.equal(await portfolio.getAttribute("target"), null);
          await portfolio.click();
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
          await page.getByRole("link", { name: "Read case study about JPScents" }).click();
          await page.waitForURL("**/work/jpscents");
          await page.getByRole("heading", { name: "JPScents", level: 1, exact: true }).waitFor();
          await page.waitForFunction(() => document.title.startsWith("JPScents"));
          assert.match(await page.title(), /^JPScents/);
          assert.equal(
            await page.locator('head link[rel="canonical"][href$="/work/jpscents"]').count(),
            1,
          );
          await page.getByRole("heading", { name: "The outcome" }).waitFor();
          await page.getByRole("link", { name: "All case studies" }).click();
          await page.waitForURL("**/work");
          await page.getByRole("heading", { name: "/ SELECTED WORK" }).waitFor();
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

const STRIPE_FIXTURE_CHECKOUT = "https://checkout.stripe.com/c/pay/disposable-fixture";

const shoppingPath = "/services/shopping-assistant";

const shoppingTitle = "Turn product enquiries into sales.";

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

function deliverCheckout(valid = true) {
  const body = JSON.stringify({
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: "cs_test_disposable_fixture" } },
  });

  const time = Math.floor(Date.now() / 1000);

  const signature = createHmac("sha256", "whsec_disposable_fixture_only")
    .update(`${time}.${body}`)
    .digest("hex");

  return fetch(new URL("/api/stripe/walkthrough", homepageUrl), {
    method: "POST",
    headers: { "Stripe-Signature": `t=${time},v1=${valid ? signature : "fixture-invalid"}` },
    body,
  });
}

for (const engine of ["chromium", "webkit"] as const) {
  test(`${engine}: service layout and hosted Stripe booking`, { timeout: 90_000 }, async () => {
    await assertDisposableApp(homepageUrl);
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

        await page.route(`${shoppingMediaPath}/**`, (route: FixtureRoute) => {
          const name = new URL(route.request().url()).pathname.split("/").at(-1);

          const headers = { "access-control-allow-origin": "*" };

          if (name === "walkthrough.mp4") {
            return route.fulfill({ body: clipBytes, contentType: "video/webm", headers });
          }

          if (name === "captions.vtt") {
            return route.fulfill({
              body: "WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nFixture shopper question.\n",
              contentType: "text/vtt",
              headers,
            });
          }

          return route.fulfill({ status: 404, headers });
        });

        await page.route(
          (url: URL) => url.origin === homepageUrl && url.pathname === shoppingPath,
          async (route: FixtureRoute) => {
            if (route.request().method() !== "POST") {
              return route.continue();
            }

            const response = await route.fetch({
              maxRedirects: 0,
              headers: {
                ...route.request().headers(),
                origin: `https://${new URL(homepageUrl).host}`,
                "x-vercel-forwarded-for": engine === "chromium" ? "192.0.2.12" : "192.0.2.13",
              },
            });

            return route.fulfill({ response });
          },
        );

        try {
          await page.goto(`${homepageUrl}/work`);
          const work = await page.locator("#catalogue-results").boundingBox();

          await page.goto(
            `${homepageUrl}/workflows/study-abroad?uuid=${process.env.STUDY_ABROAD_FIXTURE_INVITE}`,
          );
          const study = await page.getByRole("heading", { level: 1 }).boundingBox();

          const studyNav = await page.locator(".site-nav").boundingBox();

          assert.ok(work && study && studyNav);
          assert.ok(study.y - studyNav.y - studyNav.height >= (width === 1440 ? 47 : 31));
          assert.ok(Math.abs(study.x - work.x) <= 1);

          await page.goto(homepageUrl);
          if (width < 700) {
            await page.getByRole("link", { name: "Explore services" }).click();
          }

          await page.getByRole("link", { name: "Shopping Assistant", exact: true }).click();
          await page.waitForURL(`**${shoppingPath}`);

          const intro = page.getByRole("heading", { name: shoppingTitle, level: 1 });

          const clip = page.getByLabel("Shopping assistant demo");

          await intro.waitFor();
          await page
            .getByRole("heading", { name: "See the journey from enquiry to checkout" })
            .waitFor();
          assert.equal(await page.getByText("Demo transcript").count(), 0);
          assert.equal(await clip.getAttribute("poster"), `${shoppingMediaPath}/poster.png`);
          assert.match(await page.locator(".shopping-price").innerText(), /£5.*25 minutes/);
          assert.equal(
            await page.locator(`link[rel="canonical"][href$="${shoppingPath}"]`).count(),
            1,
          );

          const [heading, frame, header] = await Promise.all([
            intro.boundingBox(),
            page.locator(".shopping-hero").boundingBox(),
            page.locator(".site-nav").boundingBox(),
          ]);

          assert.ok(heading && frame && header);
          assert.ok(heading.y - header.y - header.height >= (width === 1440 ? 47 : 31));
          assert.ok(Math.abs(work.x - frame.x) <= 1);
          assert.ok(Math.abs(work.width - frame.width) <= 1);

          await page.keyboard.press("Tab");
          await page.getByRole("link", { name: "Watch the demo" }).focus();
          assert.equal(
            await page
              .getByRole("link", { name: "Watch the demo" })
              .evaluate((link: Element) => link.matches(":focus-visible")),
            true,
          );
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          const theme = await page.locator("html").getAttribute("data-theme");

          await page.getByRole("switch", { name: "Dark mode" }).click();
          assert.notEqual(await page.locator("html").getAttribute("data-theme"), theme);

          if (width !== (engine === "chromium" ? 1440 : 390)) {
            continue;
          }

          await setShoppingFixture({ reset: true });
          if (engine === "chromium") {
            await clip.evaluate((video: HTMLVideoElement) => {
              video.textTracks[0].mode = "showing";

              return video.play();
            });
            await page.waitForFunction(
              () => document.querySelector("video")?.textTracks[0].cues?.length === 1,
            );
          } else {
            await clip.dispatchEvent("error");
            await page.getByText("The video is unavailable.").waitFor();
            await page.getByRole("link", { name: "Book a store walkthrough" }).click();
          }

          const booking = page.getByRole("region", { name: "Choose a time" });

          const slots = booking.locator("[data-booking-slot]");

          await slots.first().click();
          await booking.getByRole("button", { name: "Book it" }).click();
          const pay = booking.getByRole("button", { name: "Pay £5 via Stripe" });

          await pay.click();
          await booking.getByText("Enter your name.").waitFor();
          await booking.getByText("Enter your email address.").waitFor();
          await booking.getByLabel("Name").fill("Test Shopper");
          await booking.getByLabel("Email").fill(`${engine}@example.test`);
          await page.route(STRIPE_FIXTURE_CHECKOUT, (route: FixtureRoute) =>
            route.fulfill({ body: "Stripe hosted Checkout fixture", contentType: "text/html" }),
          );

          await pay.click();
          await page.waitForURL(STRIPE_FIXTURE_CHECKOUT);
          assert.equal(await page.getByText("Stripe hosted Checkout fixture").isVisible(), true);
          const readFixture = async () => (await fetch(bookingFixtureControl())).json();

          const started = await readFixture();

          assert.equal(started.checkout.amount, 500);
          assert.equal(started.checkout.currency, "gbp");
          assert.deepEqual(started.writes, []);
          assert.equal((await deliverCheckout(false)).status, 400);
          assert.equal((await deliverCheckout()).status, 204);
          assert.deepEqual((await readFixture()).writes, []);

          const returned = new URL(
            started.checkout.successUrl.replace("{CHECKOUT_SESSION_ID}", started.checkout.id),
          );

          assert.equal(returned.searchParams.get("session_id"), started.checkout.id);
          assert.equal(returned.hash, "#booking-status");

          const returnPage = await page.goto(
            homepageUrl + returned.pathname + returned.search + returned.hash,
          );

          assert.equal(returnPage?.headers()["referrer-policy"], "strict-origin");
          const statusPanel = page.locator("#booking-status");

          await statusPanel
            .getByRole("heading", { name: "Confirming your payment…", level: 2 })
            .waitFor();
          assert.ok(await intro.isVisible());
          assert.ok(await clip.isVisible());
          assert.ok(
            await page.getByRole("heading", { name: "A walkthrough for your store." }).isVisible(),
          );
          assert.equal(
            await page.getByRole("link", { name: "View booking status" }).getAttribute("href"),
            "#booking-status",
          );
          assert.equal(await page.getByRole("region", { name: "Choose a time" }).count(), 0);

          await page.waitForFunction(() => {
            const panel = document.querySelector("#booking-status")?.getBoundingClientRect();

            const nav = document.querySelector(".site-nav")?.getBoundingClientRect();

            return !!(panel && nav && panel.top >= nav.bottom && panel.top < innerHeight);
          });

          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          assert.equal(
            await statusPanel.getByRole("heading", { name: "Booking confirmed" }).count(),
            0,
          );
          assert.equal(
            await page.getByRole("link", { name: "Contact me for help" }).isVisible(),
            true,
          );

          await setShoppingFixture({
            paid: true,
            loseEmailMarkerAcknowledgement: engine === "chromium",
          });
          await page.getByRole("heading", { name: "Payment received" }).waitFor();
          assert.deepEqual((await readFixture()).writes, []);
          if (engine === "webkit") {
            const { startsAt } = started.checkout.metadata;

            await setShoppingFixture({
              busy: [
                {
                  start: startsAt,
                  end: new Date(Date.parse(startsAt) + 25 * 60_000).toISOString(),
                },
              ],
            });
          }

          assert.equal((await deliverCheckout()).status, 204);
          assert.equal((await deliverCheckout()).status, 204);

          const settled = await readFixture();

          assert.deepEqual(
            settled.writes,
            engine === "chromium" ? ["create", "add-guest-without-email"] : [],
          );
          assert.equal(settled.messages.length, engine === "chromium" ? 2 : 1);
          assert.match(settled.messages[0].subject, /^Payment received/);
          assert.deepEqual(settled.messages[0].to, [`${engine}@example.test`]);
          assert.match(settled.messages[0].html, /logo-dark\.png/);
          assert.equal(settled.messages[0].attachments, undefined);
          assert.equal(settled.refunds, engine === "chromium" ? 0 : 1);
          assert.equal(settled.airtableRequests, 0);

          if (engine === "chromium") {
            const [event] = settled.events;

            assert.equal(event.visibility, "private");
            assert.deepEqual(event.attendees, [{ email: "chromium@example.test" }]);
            assert.equal(event.hangoutLink, "https://meet.google.com/fixture");
            assert.match(settled.messages[1].subject, /^Booking confirmed/);
            assert.deepEqual(settled.messages[1].to, ["chromium@example.test"]);
            const [attachment] = settled.messages[1].attachments;

            assert.equal(attachment.content_type, "text/calendar; method=REQUEST; charset=UTF-8");
            const ics = Buffer.from(attachment.content, "base64")
              .toString()
              .replaceAll("\r\n ", "");

            assert.ok(ics.includes("UID:" + event.iCalUID));
            assert.ok(ics.includes(event.hangoutLink));
            assert.equal(
              Date.parse(event.end.dateTime) - Date.parse(event.start.dateTime),
              25 * 60_000,
            );
          }

          await statusPanel
            .getByRole("heading", {
              name: engine === "chromium" ? "Booking confirmed" : "Payment refunded",
            })
            .waitFor();
          assert.equal(await page.getByRole("button", { name: "Retry invitation" }).count(), 0);
          assert.equal(await page.getByRole("region", { name: "Choose a time" }).count(), 0);

          await page.goto(`${homepageUrl}${shoppingPath}?checkout=returned&session_id=invalid`);
          await page.getByRole("heading", { name: "We couldn’t check your booking" }).waitFor();
          assert.equal(await page.getByRole("heading", { name: "Booking confirmed" }).count(), 0);
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  });
}
