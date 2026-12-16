import assert from "node:assert/strict";
import { homepageUrl as base } from "./browser.config.ts";

const documentReady = { waitUntil: "domcontentloaded" };

export async function exerciseWorkNavigation(page, phone, click) {
  await page.goto(`${base}/work/jpscents`, documentReady);
  const nav = page.getByRole("navigation", { name: "Primary" });

  if (phone) {
    assert.equal(await nav.count(), 0);
    await click(page.getByRole("link", { name: "Freeman Madudili home" }));
    await page.waitForURL(base + "/", documentReady);
  } else {
    assert.deepEqual(await nav.getByRole("link").allTextContents(), [
      "What I do",
      "Work",
      "Services",
      "Results",
      "FAQ",
    ]);
    await click(nav.getByRole("link", { name: "Services" }));
    await page.waitForURL(base + "/services", documentReady);
    await page.getByRole("heading", { name: "One system for your prospects." }).waitFor();
    await click(page.getByRole("banner").getByRole("link", { name: "Freeman Madudili home" }));
    await page.waitForURL(base + "/", documentReady);
  }

  await click(page.getByRole("link", { name: "Experience", exact: true }));
  await page.waitForURL("**/#experience", documentReady);
  await page.waitForFunction(() => {
    const anchor = document.querySelector("#experience");

    return (
      anchor &&
      anchor.getBoundingClientRect().top >= 82 &&
      anchor.getBoundingClientRect().top < innerHeight
    );
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await click(page.getByRole("button", { name: /2022–2023 Pay4Me/ }));
  const experience = page.getByRole("dialog", { name: "Pay4Me" });

  await click(experience.getByRole("button", { name: "Close experience detail" }));
  await experience.waitFor({ state: "hidden" });
  const offers = page.locator("#services");

  assert.equal(
    await offers.getByRole("link", { name: "Explore my workflow services" }).getAttribute("href"),
    "/services",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await click(offers.getByRole("link", { name: "Sign up for the toolkit" }));
  await page.waitForURL("**/services#outreach-toolkit", documentReady);
  await page.waitForFunction(() => {
    const offer = document.querySelector("#outreach-toolkit")?.getBoundingClientRect();

    const nav = document.querySelector(".site-nav")?.getBoundingClientRect();

    return Boolean(offer && nav && offer.top >= nav.bottom - 1 && offer.top < innerHeight / 2);
  });
}
