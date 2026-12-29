import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

test("proxy allows the homepage and working system routes", async () => {
  for (const path of [
    "/",
    "/services",
    "/services/automations",
    "/services/e-commerce?ref=linkedin",
    "/services/assessment/book",
    "/work",
    "/work/jpscents",
    "/work/missing-project",
    "/api/unknown",
    "/images/logo.svg",
    "/videos/portfolio-clip.webm",
    "/icon.svg",
    "/2b5064e8-eb63-4bb5-9d84-aac6fdb5ef1f.html",
    "/opengraph-image",
    "/robots.txt",
    "/sitemap.xml",
    "/llms.txt",
  ]) {
    const response = await proxy(new NextRequest(`https://freeman.dev${path}`));

    assert.equal(response.headers.get("x-middleware-next"), "1", path);
  }
});

test("unpublished ARD discovery endpoints return direct 404 responses", async () => {
  for (const path of ["/.well-known/ard.json", "/.well-known/ai-catalog.json?view=full"]) {
    const response = await proxy(new NextRequest(`https://freeman.dev${path}`));

    assert.equal(response.status, 404, path);
    assert.equal(response.headers.has("location"), false, path);
    assert.equal(response.headers.has("x-middleware-next"), false, path);
  }
});

test("the retired Services archive redirects permanently in one hop", async () => {
  for (const path of ["/services-old", "/services-old/?ref=bookmark"]) {
    const response = await proxy(new NextRequest(`https://freeman.dev${path}`));

    assert.equal(response.status, 308);
    assert.equal(
      response.headers.get("location"),
      `https://freeman.dev/services${path.includes("?") ? "?ref=bookmark" : ""}`,
    );
  }
});

test("the retired Shopping Assistant offer redirects to the assessment section", async () => {
  for (const query of ["", "?checkout=cancelled", "?checkout=returned&session_id=invalid"]) {
    const response = await proxy(
      new NextRequest(`https://freeman.dev/services/shopping-assistant${query}`),
    );

    assert.equal(response.status, 303, query);
    assert.equal(
      response.headers.get("location"),
      "https://freeman.dev/services#services-closing-cta",
    );
  }
});

test("a previously issued Shopping Assistant Checkout returns to the private booking status", async () => {
  const response = await proxy(
    new NextRequest(
      "https://freeman.dev/services/shopping-assistant?checkout=returned&session_id=cs_test_checkout123&extra=ignored",
    ),
  );

  assert.equal(response.status, 303);
  assert.equal(
    response.headers.get("location"),
    "https://freeman.dev/services/assessment/book?checkout=returned&session_id=cs_test_checkout123&legacy=1#booking-status",
  );
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});

test("the assessment booking route keeps Checkout tokens out of referrers and caches", async () => {
  const response = await proxy(
    new NextRequest(
      "https://freeman.dev/services/assessment/book?checkout=returned&session_id=cs_test_checkout123",
    ),
  );

  assert.equal(response.headers.get("x-middleware-next"), "1");
  assert.equal(response.headers.get("referrer-policy"), "strict-origin");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});

test("proxy redirects every other public page to the homepage", async () => {
  for (const path of [
    "/about",
    "/audit",
    "/home-old",
    "/work-old",
    "/services/unknown",
    "/services/automations-old",
    "/services/e-commerce/extra",
    "/services-old/unknown",
    "/about-old",
    "/demo/study-abroad/old-invite",
    "/unknown/nested-page",
    "/old-page.html",
    "/images-old",
    "/api-old",
    "/llms.txt.bak",
    "/llms.txt/extra",
    "/.well-known/ard.json.bak",
    "/.well-known/ai-catalog.json/extra",
  ]) {
    const response = await proxy(new NextRequest(`https://freeman.dev${path}`));

    assert.equal(response.status, 307, path);
    assert.equal(response.headers.get("location"), "https://freeman.dev/", path);
  }
});

test("proxy passes the Study Abroad walkthrough with a private referrer policy", async () => {
  for (const path of ["/workflows/study-abroad", "/workflows/study-abroad?uuid=bad-invite"]) {
    const response = await proxy(new NextRequest(`https://freeman.dev${path}`));

    assert.equal(response.headers.get("x-middleware-next"), "1", path);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer", path);
  }
});

test("public redirects retain query parameters and citation fragments", async () => {
  const response = await proxy(
    new NextRequest("https://freeman.dev/about?ref=portfolio#about-journey"),
  );

  assert.equal(
    response.headers.get("location"),
    "https://freeman.dev/?ref=portfolio#about-journey",
  );
});

test("former admin and auth pages return 404 without invoking authentication", async () => {
  for (const path of ["/admin", "/admin/login", "/admin/projects", "/auth", "/auth/confirm"]) {
    const response = await proxy(new NextRequest(`https://freeman.dev${path}`));

    assert.equal(response.status, 404, path);
    assert.equal(response.headers.has("location"), false);
  }
});
