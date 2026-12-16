import { browserExecutables, playwrightModule } from "./browser.config";

export type BookingBrowser = "chromium" | "webkit";

async function launchBookingBrowser(engine: BookingBrowser) {
  const browsers = await import(playwrightModule);

  return browsers[engine].launch({ executablePath: browserExecutables[engine] });
}

type BookingBrowserOptions = {
  phone: boolean;
  desktopHeight: number;
  reducedMotion: "reduce" | "no-preference";
};

function newBookingPage(
  browser: Awaited<ReturnType<typeof launchBookingBrowser>>,
  { phone, desktopHeight, reducedMotion }: BookingBrowserOptions,
) {
  return browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: desktopHeight },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion,
  });
}

export type BookingPage = Awaited<ReturnType<typeof newBookingPage>>;

export async function withBookingBrowser(
  engine: BookingBrowser,
  options: BookingBrowserOptions,
  exercise: (page: BookingPage) => Promise<void>,
) {
  const browser = await launchBookingBrowser(engine);

  try {
    await exercise(await newBookingPage(browser, options));
  } finally {
    await browser.close();
  }
}
