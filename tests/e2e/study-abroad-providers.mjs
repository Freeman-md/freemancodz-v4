import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";

export const TEST_INVITE = "00000000-0000-4000-8000-000000000021";
const PROSPECT_ID = "recBookingFixture";

// The staged Next process uses the real adapters against these loopback providers.
const fixtureOrigin = process.env.STUDY_ABROAD_FIXTURE_ORIGIN;

if (fixtureOrigin) {
  const request = globalThis.fetch;

  const origins = new Map([
    ["https://api.airtable.com", "/airtable"],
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

async function requestJson(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function startStudyAbroadProviders() {
  const events = new Map();

  const calls = new Map();

  const writes = [];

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
        events.clear();
        calls.clear();
        writes.length = 0;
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
        events: [...events.values()],
        calls: [...calls.values()],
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
      return respond(response, { pathname: url.searchParams.get("url"), uploadedAt: new Date(0) });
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
      /^\/google\/calendar\/v3\/calendars\/primary\/events(?:\/([^/]+))?$/,
    );

    if (eventPath) {
      if (request.method === "POST") {
        const event = await requestJson(request);

        assert.ok(
          ["Shopping Assistant walkthrough call", "Study Abroad walkthrough call"].includes(
            event.summary,
          ),
        );
        if (event.summary === "Shopping Assistant walkthrough call") {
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
        events.set(event.id, { ...event, etag: '"calendar-v1"' });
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

      const event = events.get(eventPath[1]);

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

        assert.equal(url.searchParams.get("sendUpdates"), "all");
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

        writes.push("invite");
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
