import assert from "node:assert/strict";
import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";
import { type BookingPage, withBookingBrowser } from "./booking-browser";
import { homepageUrl } from "./browser.config";

const publicOrigin = "https://freemanmadudili.com";

const sharePages = [
  {
    path: "/services/automations",
    title: "AI Systems & Workflow Automation | Freemancodz",
    image: "/images/services/share-automations.png",
  },
  {
    path: "/services/e-commerce",
    title: "E-commerce Development | Freemancodz",
    image: "/images/services/share-e-commerce.png",
  },
];

async function checkShareMetadata(page: BookingPage, route: (typeof sharePages)[number]) {
  const response = await fetch(homepageUrl + route.path, {
    headers: { "user-agent": "LinkedInBot/1.0" },
    redirect: "manual",
  });

  assert.equal(response.status, 200);

  const html = await response.text();

  const headEnd = html.indexOf("</head>");

  assert.ok(headEnd > 0);
  const source = await page.evaluate(
    (markup: string) => {
      const { head, title } = new DOMParser().parseFromString(markup, "text/html");

      return {
        title,
        canonicals: [...head.querySelectorAll('link[rel="canonical"]')].map((link) =>
          link.getAttribute("href"),
        ),
        meta: [...head.querySelectorAll("meta[content]")].map((meta) => ({
          key: meta.getAttribute("property") ?? meta.getAttribute("name"),
          value: meta.getAttribute("content"),
        })),
      };
    },
    html.slice(0, headEnd),
  );

  const values = (key: string) =>
    source.meta
      .filter((tag: { key: string | null }) => tag.key === key)
      .map((tag: { value: string | null }) => tag.value);

  assert.equal(source.title, route.title);
  assert.deepEqual(source.canonicals, [publicOrigin + "/services"]);
  assert.deepEqual(values("og:url"), [publicOrigin + route.path]);
  assert.deepEqual(values("og:title"), [route.title]);
  assert.deepEqual(values("twitter:title"), [route.title]);
  assert.deepEqual(values("og:image"), [publicOrigin + route.image]);
  assert.deepEqual(values("twitter:image"), [publicOrigin + route.image]);
  assert.deepEqual(values("og:image:width"), ["1200"]);
  assert.deepEqual(values("og:image:height"), ["675"]);
  assert.deepEqual(values("twitter:card"), ["summary_large_image"]);
  const descriptions = values("og:description");

  assert.equal(descriptions.length, 1);
  assert.ok(descriptions[0]);
  assert.deepEqual(values("twitter:description"), descriptions);

  const image = await fetch(homepageUrl + route.image, { redirect: "manual" });

  assert.equal(image.status, 200);
  assert.match(image.headers.get("content-type") ?? "", /^image\/png\b/);
  const png = Buffer.from(await image.arrayBuffer());

  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 675]);

  return descriptions[0];
}

for (const engine of ["chromium", "webkit"] as const) {
  test(`${engine}: service share pages keep their cards and open the Services experience`, async () => {
    await assertDisposableApp(homepageUrl);
    await withBookingBrowser(
      engine,
      { phone: engine === "webkit", desktopHeight: 900, reducedMotion: "reduce" },
      async (page) => {
        const descriptions = new Set();

        for (const route of sharePages) {
          descriptions.add(await checkShareMetadata(page, route));
          const response = await page.goto(homepageUrl + route.path);

          assert.equal(response?.status(), 200);
          assert.equal(new URL(page.url()).pathname, route.path);
          await page
            .getByRole("heading", { level: 1, name: "Your business runs on a handful of tools." })
            .waitFor();
          await page.getByRole("link", { name: "Book a free review" }).click();
          await page.waitForURL("**/services/assessment/book");
          await page.getByRole("heading", { level: 1, name: "Workflow Review" }).waitFor();
        }

        assert.equal(descriptions.size, sharePages.length);
      },
    );
  });
}
