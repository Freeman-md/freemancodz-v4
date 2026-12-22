import assert from "node:assert/strict";
import { homepageUrl as base } from "./browser.config.ts";

const documentReady = { waitUntil: "domcontentloaded" };

const orderedTitles = [
  "Intelligent e-commerce for your business.",
  "Turn creative enquiries into clear briefs.",
  "Payments that work across borders.",
  "From enquiry to booked appointment.",
  "Keep important email updates in one place.",
  "Sell resources and consultations from one site.",
  "Make everyday interfaces easier to use.",
  "Review and send outreach from one queue.",
  "Test how a backend recovers from faults.",
];

async function assertFocused(locator) {
  await locator.and(locator.page().locator(":focus")).waitFor();
}

export async function exerciseWorkCatalogue(page, phone, click) {
  await page.goto(base, documentReady);
  const portfolio = page.getByRole("link", { name: "Browse case studies" }).first();

  assert.equal(await portfolio.getAttribute("href"), "/work");
  await click(portfolio);
  await page.waitForURL("**/work", documentReady);
  await page.getByRole("heading", { name: "/ SELECTED WORK" }).waitFor();
  await page.locator('head link[rel="canonical"][href$="/work"]').waitFor({ state: "attached" });
  assert.match(await page.title(), /^Work/);
  const workDocument = await (await page.request.get(`${base}/work`)).text();

  assert.deepEqual(
    Array.from(
      workDocument.matchAll(/<link rel="canonical" href="([^"]+)"/g),
      ([, href]) => new URL(href).pathname,
    ),
    ["/work"],
  );
  assert.equal(await page.getByRole("link", { name: /View (all|rest of) work/ }).count(), 0);
  assert.equal(await page.locator("#catalogue-results .home-project-excerpts").count(), 0);

  for (const [name, expected] of [
    ["All", orderedTitles],
    ["Explorations", orderedTitles.slice(6)],
    ["Real projects", orderedTitles.slice(0, 6)],
    ["All", orderedTitles],
  ]) {
    const filter = page.getByRole("button", { name, exact: true });

    if (phone) {
      await click(filter);
    } else {
      await filter.focus();
      await filter.press("Space");
      await assertFocused(filter);
    }

    assert.equal(await filter.getAttribute("aria-pressed"), "true");
    assert.deepEqual(
      await page.locator("#catalogue-results article h3").allTextContents(),
      expected,
    );
    assert.equal(await page.getByRole("status").textContent(), `${expected.length} projects shown`);
  }

  assert.equal(
    await page.getByRole("link", { name: "Visit Debby Art & Prints website" }).getAttribute("href"),
    "https://www.debbyartprints.com.ng",
  );
  assert.equal(
    await page.getByRole("link", { name: "Visit JPScents website" }).getAttribute("href"),
    "https://jpscents.shop",
  );
  assert.equal(
    await page
      .getByRole("link", { name: /^View the (Debby Art & Prints|JPScents|Email PA) repository$/ })
      .count(),
    0,
  );
  await click(page.getByRole("link", { name: "Read case study about JPScents" }));
  await page.waitForURL("**/work/jpscents", documentReady);
  await page.getByRole("heading", { name: "JPScents", level: 1 }).waitFor();
  const refreshed = await page.reload(documentReady);

  assert.equal(refreshed?.status(), 200);
  assert.match(await page.title(), /^JPScents/);
  assert.match(
    await page.locator('link[rel="canonical"]').getAttribute("href"),
    /\/work\/jpscents$/,
  );
  assert.equal(
    await page.getByRole("link", { name: "Visit JPScents", exact: true }).getAttribute("href"),
    "https://jpscents.shop",
  );
  const contribution = page.getByRole("heading", { name: "What I built" }).locator("..");

  const outcome = page.getByRole("heading", { name: "The outcome" }).locator("..");

  await contribution.getByText(/guest checkout.*through Paystack/).waitFor();
  await outcome.getByText(/live purchase confirmed.*paid order/).waitFor();
  await page.getByText("Paystack payment verification", { exact: true }).waitFor();
  assert.equal(await page.getByText(/WhatsApp/).count(), 1);
  assert.match(
    await outcome
      .getByRole("link", { name: "View the checkout implementation" })
      .getAttribute("href"),
    /^https:\/\/github\.com\/JPScents\/JPScents\/blob\/[a-f0-9]{40}\/README\.md$/,
  );
  assert.equal(await page.locator(".case-comparison").count(), 0);
  assert.equal(
    await page.getByRole("button", { name: /Request Product development/ }).isDisabled(),
    true,
  );
  await page.goto(`${base}/work/interface-studies`, documentReady);
  await page.getByRole("heading", { name: "What I explored" }).waitFor();
  await page.getByRole("heading", { name: "What I learned" }).waitFor();
  assert.equal(await page.locator(".case-comparison").count(), 0);
  assert.equal(
    await page.getByRole("link", { name: "View the UI Builds repository" }).getAttribute("href"),
    "https://github.com/Freeman-md/ui-builds",
  );
  await page.goto(`${base}/work/email-pa`, documentReady);
  assert.equal(await page.locator(".case-banner a.home-action").count(), 0);
  assert.equal(
    await page.getByRole("button", { name: /Request Automation \+ AI/ }).isDisabled(),
    true,
  );
  const missing = await page.goto(`${base}/work/missing-project`, documentReady);

  assert.equal(missing?.status(), 404);
  assert.match(await missing.text(), /<h1[^>]*>Page not found<\/h1>/);
  assert.equal(
    await page.getByRole("link", { name: "Back to Work" }).getAttribute("href"),
    "/work",
  );

  for (const route of [
    "/admin",
    "/admin/login",
    "/auth/confirm",
    "/api/admin/media",
    "/api/internal/search-index-worker",
  ]) {
    assert.equal((await page.request.get(base + route)).status(), 404, route);
  }
}
