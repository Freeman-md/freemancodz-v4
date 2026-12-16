import { assertDisposableApp } from "../integration/disposable-target.ts";
import assert from "node:assert/strict";
import { browserExecutables, homepageUrl as base, playwrightModule } from "./browser.config.ts";

import { exerciseWorkCatalogue } from "./work-catalogue-journey.mjs";
import { capture, playback } from "./work-media-journey.mjs";
import { exerciseWorkNavigation } from "./work-navigation-journey.mjs";

await assertDisposableApp(base);

const { chromium, webkit } = await import(playwrightModule);

async function journey(browser, phone) {
  const viewport = phone ? { width: 390, height: 844 } : { width: 1440, height: 960 };

  const context = await browser.newContext({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: "reduce",
  });

  const page = await context.newPage();

  page.setDefaultTimeout(8500);
  const click = (target) => (phone ? target.tap() : target.click());

  const errors = [];

  page.on("pageerror", (error) => errors.push(error.message));

  try {
    await exerciseWorkCatalogue(page, phone, click);
    await exerciseWorkNavigation(page, phone, click);
    assert.deepEqual(errors, []);

    console.log(
      `${browser.browserType().name()} ${phone ? "390px touch" : "1440px keyboard/pointer"} work journey passed`,
    );
  } finally {
    await context.close();
  }
}

for (const [engine, executablePath] of [
  [chromium, browserExecutables.chromium],
  [webkit, browserExecutables.webkit],
]) {
  const browser = await engine.launch({ executablePath });

  try {
    if (process.env.PORTFOLIO_MEDIA_ONLY !== "1") {
      await journey(browser, false);
      await journey(browser, true);
      if (engine === chromium) {
        await capture(browser);
      }
    }

    await playback(browser);
  } finally {
    await browser.close();
  }
}
