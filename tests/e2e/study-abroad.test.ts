import test from "node:test";
import { assertDisposableApp } from "../integration/disposable-target";

import { homepageUrl } from "./browser.config";
import { withBookingBrowser } from "./booking-browser";
import { playStudyAbroadWalkthrough } from "./study-abroad-browser-journey";
import { configureFixture, verifyStudyAbroadBooking } from "./study-abroad-booking-journey";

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

        const reducedMotion = phone && engine === "webkit" ? "reduce" : "no-preference";

        await withBookingBrowser(
          engine,
          { phone, desktopHeight: 1000, reducedMotion },
          async (page) => {
            const finishWalkthrough = await playStudyAbroadWalkthrough(page, engine, phone);

            await verifyStudyAbroadBooking(page, engine, phone, finishWalkthrough);
          },
        );
      },
    );
  }
}
