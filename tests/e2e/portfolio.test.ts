import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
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
            .getByRole("heading", {
              name: "From first click. To a job well done.",
            })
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
              .getByRole("link", {
                name: "Contact Freeman Madudili",
                exact: true,
              })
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
                (
                  await context.request.post(`${homepageUrl}${path}`, {
                    data: {},
                  })
                ).status(),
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

const bookingPath = "/services/assessment/book";

const assessmentPath = "/services#workflow-assessment";

const legacyPath = "/services/shopping-assistant";

type BookingRoute = {
  request(): { method(): string; headers(): Record<string, string> };
  continue(): Promise<void>;
  fetch(options: { headers: Record<string, string>; maxRedirects: number }): Promise<unknown>;
  fulfill(options: { body: string; contentType: string } | { response: unknown }): Promise<void>;
};

function bookingFixtureControl() {
  const target = new URL("/control", process.env.STUDY_ABROAD_FIXTURE_ORIGIN);

  assert.equal(target.protocol, "http:");
  assert.equal(target.hostname, "127.0.0.1");

  return target;
}

async function changeBookingFixture(body: object) {
  const response = await fetch(bookingFixtureControl(), {
    method: "POST",
    body: JSON.stringify(body),
  });

  assert.equal(response.status, 200);
}

async function readBookingFixture() {
  return (await fetch(bookingFixtureControl())).json();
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
    headers: {
      "Stripe-Signature": `t=${time},v1=${valid ? signature : "fixture-invalid"}`,
    },
    body,
  });
}

function inFixture(url: URL) {
  return homepageUrl + url.pathname + url.search + url.hash;
}

for (const engine of ["chromium", "webkit"] as const) {
  test(
    `${engine}: assessment sales, Stripe Checkout and booking status`,
    { timeout: 90_000 },
    async () => {
      await assertDisposableApp(homepageUrl);
      const browsers = await import(playwrightModule);

      const phone = engine === "webkit";

      const browser = await browsers[engine].launch({
        executablePath: browserExecutables[engine],
      });

      try {
        const page = await browser.newPage({
          viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
          isMobile: phone,
          hasTouch: phone,
          reducedMotion: phone ? "reduce" : "no-preference",
        });

        await changeBookingFixture({ reset: true });

        await page.route(
          (url: URL) => url.origin === homepageUrl && url.pathname === bookingPath,
          async (route: BookingRoute) => {
            if (route.request().method() !== "POST") {
              return route.continue();
            }

            const headers = route.request().headers();

            assert.equal(headers.origin, homepageUrl);

            const response = await route.fetch({
              maxRedirects: 0,
              headers: {
                ...headers,
                origin: `https://${new URL(homepageUrl).host}`,
                "x-vercel-forwarded-for": phone ? "192.0.2.13" : "192.0.2.12",
              },
            });

            return route.fulfill({ response });
          },
        );

        await page.route(STRIPE_FIXTURE_CHECKOUT, (route: BookingRoute) =>
          route.fulfill({
            body: "Stripe hosted Checkout fixture",
            contentType: "text/html",
          }),
        );

        await page.goto(homepageUrl + legacyPath);
        await page.waitForURL(homepageUrl + assessmentPath);
        await page.waitForFunction(() => {
          const assessment = document
            .querySelector("#workflow-assessment")
            ?.getBoundingClientRect();

          const header = document.querySelector(".site-nav")?.getBoundingClientRect();

          return Boolean(
            assessment &&
            header &&
            assessment.top >= header.bottom - 1 &&
            assessment.top < innerHeight / 3,
          );
        });

        const assessment = page.locator("#workflow-assessment");

        await assessment
          .getByRole("heading", {
            name: "What could this look like for your business?",
          })
          .waitFor();
        await assessment.getByRole("link", { name: "Book your assessment" }).click();
        await page.waitForURL(homepageUrl + bookingPath);

        await page
          .getByRole("heading", {
            name: "Personalised Workflow Assessment",
            level: 1,
          })
          .waitFor();
        assert.match(await page.getByRole("complementary").innerText(), /£100/);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

        const availability = page.getByRole("button", {
          name: "See available times",
        });

        await availability.click();
        await page.getByText("Enter your name.").waitFor();
        await page.getByText("Enter your email address.").waitFor();

        const address = `${engine}@example.org`;

        await page.getByLabel("Full name").fill("Alex Test");
        await page.getByLabel("Email address").fill(address);
        await page.getByLabel("Business name").fill("Fixture Business");
        await page.getByLabel("Website").fill("example.org");
        await page.getByLabel("Industry").fill("Design");
        await page.getByLabel("What does your business do?").fill("We design signs for shops.");
        await page.getByLabel("What would you like to improve?").fill("Private fixture note");
        await availability.click();

        const times = page.getByRole("region", { name: "Choose a time" });

        const slots = times.locator("[data-booking-slot]");

        await slots.first().waitFor();
        assert.ok(
          (await slots.allTextContents()).every((time: string) => /^(12|13):00$/.test(time.trim())),
        );
        await slots.first().click();
        await times.getByRole("button", { name: "Pay £100 with Stripe" }).click();
        await page.waitForURL(STRIPE_FIXTURE_CHECKOUT);

        const started = await readBookingFixture();

        assert.equal(started.checkout.amount, 10_000);
        assert.equal(started.checkout.currency, "gbp");
        assert.equal(started.checkout.metadata.purpose, "workflow_assessment");
        assert.equal(started.checkout.metadata.businessName, "Fixture Business");
        assert.equal(started.checkout.metadata.challenge, "Private fixture note");
        assert.deepEqual(started.writes, []);

        assert.equal((await deliverCheckout(false)).status, 400);
        assert.equal((await deliverCheckout()).status, 204);
        assert.deepEqual((await readBookingFixture()).writes, []);

        await page.goto(inFixture(new URL(started.checkout.cancelUrl)));
        await page.getByText(/You left Stripe Checkout/).waitFor();
        await availability.waitFor();

        const returned = new URL(
          started.checkout.successUrl.replace("{CHECKOUT_SESSION_ID}", started.checkout.id),
        );

        assert.equal(returned.searchParams.get("session_id"), started.checkout.id);
        assert.equal(returned.pathname, bookingPath);
        assert.equal(returned.hash, "#booking-status");

        const returnPage = await page.goto(inFixture(returned));

        assert.equal(returnPage?.headers()["referrer-policy"], "strict-origin");
        const receipt = page.locator("#booking-status");

        await receipt
          .getByRole("heading", {
            name: /Checking your payment|Waiting for payment confirmation/,
          })
          .waitFor();
        assert.equal(await receipt.getByRole("heading", { name: "Assessment booked" }).count(), 0);
        assert.equal(await page.getByLabel("Business name").count(), 0);

        await changeBookingFixture({ paid: true });
        await receipt.getByRole("heading", { name: "Payment received" }).waitFor();
        assert.deepEqual((await readBookingFixture()).writes, []);

        const { startsAt } = started.checkout.metadata;

        if (phone) {
          await changeBookingFixture({
            busy: [
              {
                start: startsAt,
                end: new Date(Date.parse(startsAt) + 60 * 60_000).toISOString(),
              },
            ],
          });
        }

        assert.equal((await deliverCheckout()).status, 204);
        assert.equal((await deliverCheckout()).status, 204);

        const settled = await readBookingFixture();

        assert.deepEqual(settled.writes, phone ? [] : ["create", "invite"]);
        assert.equal(settled.refunds, phone ? 1 : 0);
        assert.equal(settled.airtableRequests, 0);
        assert.deepEqual(settled.messages, []);

        if (!phone) {
          const [event] = settled.events;

          assert.equal(event.visibility, "private");
          assert.deepEqual(event.attendees, [{ email: address }]);
          assert.equal(event.hangoutLink, "https://meet.google.com/fixture");
          assert.equal(
            Date.parse(event.end.dateTime) - Date.parse(event.start.dateTime),
            60 * 60_000,
          );
          assert.doesNotMatch(event.description, /Private fixture note|Fixture Business/);
          assert.deepEqual(settled.settlement, {
            fulfilled: true,
            bookingPurpose: "workflow_assessment",
            bookingStartsAt: startsAt,
          });
        } else {
          assert.equal(settled.settlement.fulfilled, false);
        }

        await receipt
          .getByRole("heading", {
            name: phone ? "Payment refunded" : "Assessment booked",
          })
          .waitFor();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.goto(`${homepageUrl}${bookingPath}?checkout=returned&session_id=invalid`);
        await receipt.getByRole("heading", { name: "Booking status unavailable" }).waitFor();

        const legacyEmail = `legacy-${engine}@example.test`;

        await changeBookingFixture({
          reset: true,
          legacyCheckout: { startsAt, email: legacyEmail },
        });
        const legacyCheckout = (await readBookingFixture()).checkout;

        const legacyReturn = new URL(legacyPath, homepageUrl);

        legacyReturn.searchParams.set("checkout", "returned");
        legacyReturn.searchParams.set("session_id", legacyCheckout.id);
        legacyReturn.hash = "booking-status";

        const redirect = await fetch(legacyReturn, { redirect: "manual" });

        assert.equal(redirect.status, 303);
        assert.equal(redirect.headers.get("referrer-policy"), "no-referrer");
        const destination = new URL(redirect.headers.get("location") ?? "", homepageUrl);

        assert.equal(destination.pathname, bookingPath);
        assert.equal(destination.searchParams.get("session_id"), legacyCheckout.id);
        assert.equal(destination.searchParams.get("legacy"), "1");
        assert.equal(destination.hash, "#booking-status");

        const legacyPage = await page.goto(legacyReturn.toString());

        await page.waitForURL(destination.toString());
        assert.equal(legacyPage?.headers()["referrer-policy"], "strict-origin");
        await receipt
          .getByRole("heading", {
            name: /Checking your payment|Waiting for payment confirmation/,
          })
          .waitFor();
        assert.equal(await availability.count(), 0);
        assert.equal(await receipt.getByRole("heading", { name: "Booking confirmed" }).count(), 0);
        assert.ok(await receipt.getByRole("link", { name: "Email me for help" }).isVisible());

        await changeBookingFixture({
          paid: true,
          loseEmailMarkerAcknowledgement: !phone,
          ...(phone && {
            busy: [
              {
                start: startsAt,
                end: new Date(Date.parse(startsAt) + 25 * 60_000).toISOString(),
              },
            ],
          }),
        });
        await receipt.getByRole("heading", { name: "Payment received" }).waitFor();
        assert.deepEqual((await readBookingFixture()).writes, []);
        assert.equal((await deliverCheckout()).status, 204);
        assert.equal((await deliverCheckout()).status, 204);

        const legacySettlement = await readBookingFixture();

        assert.deepEqual(
          legacySettlement.writes,
          phone ? [] : ["create", "add-guest-without-email"],
        );
        assert.equal(legacySettlement.messages.length, phone ? 1 : 2);
        assert.equal(legacySettlement.refunds, phone ? 1 : 0);
        assert.equal(legacySettlement.airtableRequests, 0);
        assert.equal(legacySettlement.settlement.bookingPurpose, undefined);
        const [legacyReceipt, legacyInvitation] = legacySettlement.messages;

        assert.match(legacyReceipt.subject, /^Payment received/);
        assert.deepEqual(legacyReceipt.to, [legacyEmail]);
        assert.match(legacyReceipt.html, /logo-dark\.png/);
        assert.equal(legacyReceipt.attachments, undefined);

        if (!phone) {
          const [event] = legacySettlement.events;

          assert.equal(event.visibility, "private");
          assert.deepEqual(event.attendees, [{ email: legacyEmail }]);
          assert.equal(event.hangoutLink, "https://meet.google.com/fixture");
          assert.equal(
            Date.parse(event.end.dateTime) - Date.parse(event.start.dateTime),
            25 * 60_000,
          );
          assert.match(legacyInvitation.subject, /^Booking confirmed/);
          assert.deepEqual(legacyInvitation.to, [legacyEmail]);
          const [attachment] = legacyInvitation.attachments;

          assert.equal(attachment.content_type, "text/calendar; method=REQUEST; charset=UTF-8");
          const ics = Buffer.from(attachment.content, "base64").toString().replaceAll("\r\n ", "");

          assert.ok(ics.includes("UID:" + event.iCalUID));
          assert.ok(ics.includes(event.hangoutLink));
        }

        await receipt
          .getByRole("heading", {
            name: phone ? "Payment refunded" : "Booking confirmed",
          })
          .waitFor();
        assert.equal(await receipt.getByRole("heading", { name: "Assessment booked" }).count(), 0);
      } finally {
        await browser.close();
      }
    },
  );
}
