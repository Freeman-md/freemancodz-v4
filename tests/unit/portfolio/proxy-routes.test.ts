import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

test("proxy allows the homepage and working system routes", async () => {
  for (const path of [
    "/",
    "/work",
    "/work/jpscents",
    "/services/shopping-assistant",
    "/work/missing-project",
    "/api/unknown",
    "/images/logo.svg",
    "/videos/portfolio-clip.webm",
    "/icon.svg",
    "/2b5064e8-eb63-4bb5-9d84-aac6fdb5ef1f.html",
    "/opengraph-image",
    "/robots.txt",
    "/sitemap.xml",
  ]) {
    const response = await proxy(new NextRequest(`https://freeman.dev${path}`));

    assert.equal(response.headers.get("x-middleware-next"), "1", path);
  }
});

test("proxy redirects every other public page to the homepage", async () => {
  for (const path of [
    "/about",
    "/audit",
    "/home-old",
    "/work-old",
    "/services/unknown",
    "/about-old",
    "/demo/study-abroad/old-invite",
    "/unknown/nested-page",
    "/old-page.html",
    "/images-old",
    "/api-old",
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
