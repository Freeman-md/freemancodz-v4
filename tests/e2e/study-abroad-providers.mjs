import { once } from "node:events";
import { createServer } from "node:http";
import { bookingCalendarProvider } from "./booking-calendar-provider.mjs";
import { bookingContentProvider } from "./booking-content-provider.mjs";
import { bookingFixtureControl } from "./booking-fixture-control.mjs";
import { bookingPaymentProvider } from "./booking-payment-provider.mjs";
import { respond } from "./booking-provider-fixtures.mjs";

export {
  BOOKING_FIXTURE_PROOF,
  STRIPE_FIXTURE_SIGNING_SECRET,
  STRIPE_FIXTURE_CHECKOUT,
  TEST_INVITE,
} from "./booking-provider-fixtures.mjs";

// The staged Next process uses the real adapters against these loopback providers.
const fixtureOrigin = process.env.STUDY_ABROAD_FIXTURE_ORIGIN;

if (fixtureOrigin) {
  const request = globalThis.fetch;

  const origins = new Map([
    ["https://api.airtable.com", "/airtable"],
    ["https://api.stripe.com", "/stripe"],
    ["https://api.resend.com", "/resend"],
    ["https://www.googleapis.com", "/google"],
    ["https://oauth2.googleapis.com", "/google"],
  ]);

  globalThis.fetch = (input, options) => {
    if (typeof input === "string" || input instanceof URL) {
      const url = new URL(input);

      const prefix = origins.get(url.origin);

      if (prefix) {
        return request(new URL(`${prefix}${url.pathname}${url.search}`, fixtureOrigin), options);
      }
    }

    return request(input, options);
  };
}

export async function startStudyAbroadProviders() {
  const state = {
    events: new Map(),
    calls: new Map(),
    writes: [],
    messages: new Map(),
    emailMetadata: {},
    loseEmailMarkerAcknowledgement: false,
    checkout: undefined,
    paid: undefined,
    refunds: undefined,
    refundRequested: undefined,
    fulfilled: undefined,
    bookingPurpose: undefined,
    bookingStartsAt: undefined,
    airtableRequests: 0,
    busy: [],
    meetReady: true,
    meetReadsRemaining: 0,
    loseAirtableAcknowledgement: false,
    loseCalendarAcknowledgement: false,
    hideReadback: false,
    guestVersionConflict: false,
    invitePreconditions: 0,
  };

  async function handle(request, response) {
    const url = new URL(request.url, "http://localhost");

    const { pathname } = url;

    if (pathname === "/control") {
      return bookingFixtureControl(state, url, request, response);
    }

    if (pathname.startsWith("/stripe/") || pathname.startsWith("/resend/")) {
      return bookingPaymentProvider(state, url, request, response);
    }

    if (pathname.startsWith("/google/")) {
      return bookingCalendarProvider(state, url, request, response);
    }

    return bookingContentProvider(state, url, request, response);
  }

  const server = createServer((request, response) => {
    void handle(request, response).catch((error) => {
      respond(response, { error: error.message }, 500);
    });
  });

  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () =>
      new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
