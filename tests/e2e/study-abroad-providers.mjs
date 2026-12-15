import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";

export const BOOKING_FIXTURE_PROOF = "disposable-paid-booking-fixture";
export const STRIPE_FIXTURE_SIGNING_SECRET = "whsec_disposable_fixture_only";
export const STRIPE_FIXTURE_CHECKOUT = "https://checkout.stripe.com/c/pay/disposable-fixture";
export const TEST_INVITE = "00000000-0000-4000-8000-000000000021";
const PROSPECT_ID = "recBookingFixture";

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

function respond(response, data, status = 200) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}

async function requestText(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString("utf8");
}

async function requestJson(request) {
  return JSON.parse(await requestText(request));
}

function legacyCheckout({ startsAt, email }) {
  const attemptId = "00000000-0000-4000-8000-000000000023";

  const name = "Legacy Test Shopper";

  const amount = 500;

  const currency = "gbp";

  const delivery = "resend-v1";

  const eventId = createHash("sha256").update(`shopping-assistant:paid:${startsAt}`).digest("hex");

  const proof = createHmac("sha256", BOOKING_FIXTURE_PROOF)
    .update(
      JSON.stringify([
        "shopping-walkthrough-checkout",
        eventId,
        attemptId,
        startsAt,
        name,
        email,
        amount,
        currency,
        delivery,
      ]),
    )
    .digest("hex");

  return {
    id: "cs_test_disposable_fixture",
    created: Math.floor(Date.now() / 1000),
    amount,
    currency,
    metadata: {
      attemptId,
      startsAt,
      name,
      email,
      amount: String(amount),
      eventId,
      purpose: "shopping_walkthrough",
      delivery,
      proof,
    },
  };
}

export async function startStudyAbroadProviders() {
  const events = new Map();

  const calls = new Map();

  const writes = [];

  const messages = new Map();

  let emailMetadata = {};

  let loseEmailMarkerAcknowledgement = false;

  let checkout;

  let paid;

  let refunds;

  let refundRequested;

  let fulfilled;

  let bookingPurpose;

  let bookingStartsAt;

  let airtableRequests = 0;

  let busy = [];

  let meetReady = true;

  let meetReadsRemaining = 0;

  let loseAirtableAcknowledgement = false;

  let loseCalendarAcknowledgement = false;

  let hideReadback = false;

  let guestVersionConflict = false;

  let invitePreconditions = 0;

  async function handle(request, response) {
    const url = new URL(request.url, "http://localhost");

    const { pathname } = url;

    if (pathname === "/control" && request.method === "POST") {
      const input = await requestJson(request);

      if (input.reset) {
        checkout = null;
        paid = false;
        refunds = 0;
        refundRequested = false;
        fulfilled = false;
        bookingPurpose = undefined;
        bookingStartsAt = undefined;
        events.clear();
        calls.clear();
        writes.length = 0;
        messages.clear();
        emailMetadata = {};
        loseEmailMarkerAcknowledgement = false;
        airtableRequests = 0;
        busy = [];
        meetReady = true;
        meetReadsRemaining = 0;
        loseAirtableAcknowledgement = false;
        loseCalendarAcknowledgement = false;
        hideReadback = false;
        guestVersionConflict = false;
        invitePreconditions = 0;
      }

      if (input.legacyCheckout) {
        assert.equal(checkout, null);
        checkout = legacyCheckout(input.legacyCheckout);
      }

      paid = input.paid ?? paid;
      loseEmailMarkerAcknowledgement =
        input.loseEmailMarkerAcknowledgement ?? loseEmailMarkerAcknowledgement;
      busy = input.busy ?? busy;
      meetReady = input.meetReady ?? meetReady;
      meetReadsRemaining = input.meetReadsRemaining ?? meetReadsRemaining;
      loseAirtableAcknowledgement =
        input.loseAirtableAcknowledgement ?? loseAirtableAcknowledgement;

      loseCalendarAcknowledgement =
        input.loseCalendarAcknowledgement ?? loseCalendarAcknowledgement;

      guestVersionConflict = input.guestVersionConflict ?? guestVersionConflict;

      return respond(response, { ok: true });
    }

    if (pathname === "/control") {
      return respond(response, {
        writes,
        airtableRequests,
        invitePreconditions,
        events: [...events.values()].map((event) => ({
          ...event,
          ...(meetReady && { hangoutLink: "https://meet.google.com/fixture" }),
        })),
        calls: [...calls.values()],
        checkout,
        refunds,
        messages: [...messages.values()],
        settlement: { fulfilled, bookingPurpose, bookingStartsAt },
      });
    }

    if (pathname === "/resend/emails" && request.method === "POST") {
      const message = await requestJson(request);

      const key = request.headers["idempotency-key"];

      if (messages.has(key)) {
        assert.deepEqual(messages.get(key), message);
      } else {
        messages.set(key, message);
      }

      return respond(response, { id: "fixture-message-" + messages.size });
    }

    if (pathname === "/stripe/v1/checkout/sessions" && request.method === "POST") {
      const params = new URLSearchParams(await requestText(request));

      const metadata = {};

      for (const [name, value] of params) {
        const key = /^metadata\[([^\]]+)\]$/.exec(name)?.[1];

        if (key) {
          metadata[key] = value;
        }
      }

      assert.deepEqual(params.getAll("allowed_payment_method_types[0]"), ["card"]);
      assert.ok(Number(params.get("expires_at")) * 1000 < Date.parse(metadata.startsAt));
      checkout = {
        id: "cs_test_disposable_fixture",
        url: STRIPE_FIXTURE_CHECKOUT,
        amount: Number(params.get("line_items[0][price_data][unit_amount]")),
        currency: params.get("line_items[0][price_data][currency]"),
        successUrl: params.get("success_url"),
        created: Math.floor(Date.now() / 1000),
        cancelUrl: params.get("cancel_url"),
        metadata,
      };

      return respond(response, checkout);
    }

    if (pathname === "/stripe/v1/checkout/sessions/cs_test_disposable_fixture" && checkout) {
      return respond(response, {
        id: checkout.id,
        metadata: checkout.metadata,
        currency: checkout.currency,
        mode: "payment",
        status: "complete",
        payment_status: paid ? "paid" : "unpaid",
        amount_total: checkout.amount,
        livemode: false,
        payment_intent: {
          id: "pi_fixture",
          created: checkout.created,
          metadata: {
            ...emailMetadata,
            walkthrough_refund: refundRequested ? "requested" : "",
            walkthrough_fulfilled: fulfilled ? "true" : "",
            booking_purpose: bookingPurpose,
            booking_starts_at: bookingStartsAt,
          },
          latest_charge: {
            amount_refunded: refunds ? checkout.amount : 0,
            receipt_url: "https://pay.stripe.com/receipts/fixture",
          },
        },
      });
    }

    if (pathname === "/stripe/v1/payment_intents/pi_fixture" && request.method === "GET") {
      return respond(response, { id: "pi_fixture", metadata: emailMetadata });
    }

    if (pathname === "/stripe/v1/payment_intents/pi_fixture" && request.method === "POST") {
      const params = new URLSearchParams(await requestText(request));

      refundRequested ||= params.get("metadata[walkthrough_refund]") === "requested";
      fulfilled ||= params.get("metadata[walkthrough_fulfilled]") === "true";
      for (const [name, value] of params) {
        const field = /^metadata\[(walkthrough_(?:payment|booking)_email_\w+)\]$/.exec(name)?.[1];

        if (field) {
          emailMetadata[field] = value;
        }
      }

      if (
        loseEmailMarkerAcknowledgement &&
        params.has("metadata[walkthrough_payment_email_attempt]")
      ) {
        return respond(response, { error: { message: "Lost metadata acknowledgement" } }, 500);
      }

      bookingPurpose = params.get("metadata[booking_purpose]") ?? bookingPurpose;
      bookingStartsAt = params.get("metadata[booking_starts_at]") ?? bookingStartsAt;

      return respond(response, { id: "pi_fixture" });
    }

    if (pathname === "/stripe/v1/refunds") {
      const fixtureRefund = {
        status: "succeeded",
        amount: checkout?.amount,
        metadata: { purpose: "walkthrough_slot_unavailable" },
      };

      if (request.method === "POST") {
        await requestText(request);
        refunds++;

        return respond(response, fixtureRefund);
      }

      return respond(response, {
        object: "list",
        data: refunds ? [fixtureRefund] : [],
        has_more: false,
      });
    }

    if (pathname === "/blob/signed-token") {
      const { pathname: blobPath, validUntil } = await requestJson(request);

      const payload = Buffer.from(
        JSON.stringify({
          pathname: blobPath,
          validUntil,
          storeId: "bookingfixture",
          operations: ["get"],
        }),
      ).toString("base64url");

      return respond(response, {
        clientSigningToken: "fixture-signer",
        delegationToken: `${payload}.fixture`,
      });
    }

    if (pathname === "/blob") {
      return respond(response, {
        pathname: url.searchParams.get("url"),
        uploadedAt: new Date(0),
      });
    }

    if (pathname === "/google/token") {
      response.writeHead(200, { "Content-Type": "application/json" });
      request.resume();
      response.end(JSON.stringify({ access_token: "fixture", expires_in: 3600 }));

      return;
    }

    if (pathname === "/google/calendar/v3/freeBusy") {
      const input = await requestJson(request);

      const periods = [
        ...busy,
        ...[...events.values()].map((event) => ({
          start: event.start.dateTime,
          end: event.end.dateTime,
        })),
      ];

      return respond(response, {
        calendars: {
          [input.items[0].id]: { busy: periods },
        },
      });
    }

    const eventPath = pathname.match(
      /^\/google\/calendar\/v3\/calendars\/(fixture-main|fixture-assessment)\/events(?:\/([^/]+))?$/,
    );

    if (eventPath) {
      if (request.method === "POST") {
        const event = await requestJson(request);

        if (event.summary === "Study Abroad walkthrough call") {
          assert.equal(eventPath[1], "fixture-main");
        } else {
          if (event.summary === "Personalised Workflow Assessment") {
            assert.equal(eventPath[1], "fixture-assessment");
          } else {
            assert.equal(event.summary, "Shopping Assistant walkthrough call");
            assert.equal(eventPath[1], "fixture-main");
          }

          assert.equal(event.visibility, "private");
          assert.equal(event.guestsCanInviteOthers, false);
          assert.equal(event.guestsCanSeeOtherGuests, false);
        }

        assert.equal(event.transparency, "opaque");
        assert.equal(event.conferenceData.createRequest.conferenceSolutionKey.type, "hangoutsMeet");
        assert.equal(url.searchParams.get("sendUpdates"), "none");
        if (events.has(event.id)) {
          return respond(response, { error: "conflict" }, 409);
        }

        writes.push("create");
        events.set(event.id, {
          ...event,
          etag: '"calendar-v1"',
          iCalUID: event.id + "@google.com",
          organizer: { email: "calendar@example.test" },
          sequence: 0,
          updated: new Date().toISOString(),
        });
        if (loseCalendarAcknowledgement) {
          loseCalendarAcknowledgement = false;
          hideReadback = true;

          return respond(response, { error: "lost fixture acknowledgement" }, 503);
        }

        return respond(response, {
          ...events.get(event.id),
          ...(meetReady ? { hangoutLink: "https://meet.google.com/fixture" } : {}),
        });
      }

      const event = events.get(eventPath[2]);

      if (request.method === "GET" && hideReadback) {
        hideReadback = false;

        return respond(response, { error: "readback delayed" }, 404);
      }

      if (!event) {
        return respond(response, { error: "missing" }, 404);
      }

      if (request.method === "GET" && meetReadsRemaining > 0) {
        meetReadsRemaining -= 1;
        if (meetReadsRemaining === 0) {
          meetReady = true;
        }
      }

      if (request.method === "PATCH") {
        const { attendees } = await requestJson(request);

        const notify =
          event.summary !== "Shopping Assistant walkthrough call" ||
          checkout?.metadata.delivery !== "resend-v1";

        assert.equal(url.searchParams.get("sendUpdates"), notify ? "all" : "none");
        assert.equal(meetReady, true);
        if (guestVersionConflict) {
          guestVersionConflict = false;
          event.etag = '"calendar-conference-version"';
        }

        if (request.headers["if-match"] !== event.etag) {
          invitePreconditions++;

          return respond(response, { error: "stale event version" }, 412);
        }

        if (event.summary === "Study Abroad walkthrough call") {
          assert.ok(calls.has(event.id));
          assert.deepEqual(attendees, [{ email: calls.get(event.id).Email }]);
        }

        writes.push(notify ? "invite" : "add-guest-without-email");
        event.attendees = attendees;
        event.etag = '"calendar-v2"';
      }

      return respond(response, {
        ...event,
        ...(meetReady ? { hangoutLink: "https://meet.google.com/fixture" } : {}),
      });
    }

    if (pathname.startsWith("/airtable/v0/")) {
      airtableRequests++;
    }

    if (pathname.startsWith("/airtable/v0/") && pathname.endsWith("/tbl9pOUEmRvpyY83l")) {
      return respond(response, {
        records:
          url.searchParams.get("filterByFormula") === `{UUID} = "${TEST_INVITE}"`
            ? [{ id: PROSPECT_ID }]
            : [],
      });
    }

    if (pathname.startsWith("/airtable/v0/") && pathname.endsWith("/tblvRRJ6dw8S1HTB7")) {
      if (request.method === "PATCH") {
        const input = await requestJson(request);

        const [{ fields }] = input.records;

        assert.deepEqual(input.performUpsert.fieldsToMergeOn, ["Calendar Event ID"]);
        assert.deepEqual(fields.Prospect, [PROSPECT_ID]);
        assert.ok(events.has(fields["Calendar Event ID"]));
        writes.push("save");
        calls.set(fields["Calendar Event ID"], fields);

        if (loseAirtableAcknowledgement) {
          return respond(response, { error: "lost fixture acknowledgement" }, 503);
        }

        return respond(response, { records: [{ fields }] });
      }

      const eventId = url.searchParams.get("filterByFormula")?.match(/"([a-f0-9]+)"$/)?.[1];

      const fields = calls.get(eventId);

      return respond(response, { records: fields ? [{ fields }] : [] });
    }

    return respond(response, { error: "Unexpected fixture request." }, 404);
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
