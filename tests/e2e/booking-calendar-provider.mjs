import assert from "node:assert/strict";
import { requestJson, respond } from "./booking-provider-fixtures.mjs";

export async function bookingCalendarProvider(state, url, request, response) {
  const { pathname } = url;

  if (pathname === "/google/token") {
    response.writeHead(200, { "Content-Type": "application/json" });
    request.resume();
    response.end(JSON.stringify({ access_token: "fixture", expires_in: 3600 }));

    return;
  }

  if (pathname === "/google/calendar/v3/freeBusy") {
    const input = await requestJson(request);

    assert.deepEqual(input.items, [{ id: "fixture-booking" }]);

    const periods = [
      ...state.busy,
      ...[...state.events.values()].map((event) => ({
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
    /^\/google\/calendar\/v3\/calendars\/(fixture-booking)\/events(?:\/([^/]+))?$/,
  );

  if (eventPath) {
    if (request.method === "POST") {
      const event = await requestJson(request);

      if (event.summary !== "Study Abroad walkthrough call") {
        assert.match(
          event.summary,
          /^(Personalised Workflow Assessment|Shopping Assistant walkthrough call|Workflow Review)$/,
        );
        assert.equal(event.visibility, "private");
        assert.equal(event.guestsCanInviteOthers, false);
        assert.equal(event.guestsCanSeeOtherGuests, false);
      }

      assert.equal(event.transparency, "opaque");
      assert.equal(event.conferenceData.createRequest.conferenceSolutionKey.type, "hangoutsMeet");
      assert.equal(url.searchParams.get("sendUpdates"), "none");
      if (state.events.has(event.id)) {
        return respond(response, { error: "conflict" }, 409);
      }

      state.writes.push("create");
      state.events.set(event.id, {
        ...event,
        etag: '"calendar-v1"',
        iCalUID: event.id + "@google.com",
        organizer: { email: "calendar@example.test" },
        sequence: 0,
        updated: new Date().toISOString(),
      });
      if (state.loseCalendarAcknowledgement) {
        state.loseCalendarAcknowledgement = false;
        state.hideReadback = true;

        return respond(response, { error: "lost fixture acknowledgement" }, 503);
      }

      return respond(response, {
        ...state.events.get(event.id),
        ...(state.meetReady ? { hangoutLink: "https://meet.google.com/fixture" } : {}),
      });
    }

    const event = state.events.get(eventPath[2]);

    if (request.method === "GET" && state.hideReadback) {
      state.hideReadback = false;

      return respond(response, { error: "readback delayed" }, 404);
    }

    if (!event) {
      return respond(response, { error: "missing" }, 404);
    }

    if (request.method === "GET" && state.meetReadsRemaining > 0) {
      state.meetReadsRemaining -= 1;
      if (state.meetReadsRemaining === 0) {
        state.meetReady = true;
      }
    }

    if (request.method === "PATCH") {
      const { attendees } = await requestJson(request);

      const notify =
        event.summary !== "Shopping Assistant walkthrough call" ||
        state.checkout?.metadata.delivery !== "resend-v1";

      assert.equal(url.searchParams.get("sendUpdates"), notify ? "all" : "none");
      assert.equal(state.meetReady, true);
      if (state.guestVersionConflict) {
        state.guestVersionConflict = false;
        event.etag = '"calendar-conference-version"';
      }

      if (request.headers["if-match"] !== event.etag) {
        state.invitePreconditions++;

        return respond(response, { error: "stale event version" }, 412);
      }

      if (event.summary === "Study Abroad walkthrough call") {
        assert.ok(state.calls.has(event.id));
        assert.deepEqual(attendees, [{ email: state.calls.get(event.id).Email }]);
      }

      state.writes.push(notify ? "invite" : "add-guest-without-email");
      event.attendees = attendees;
      event.etag = '"calendar-v2"';
    }

    return respond(response, {
      ...event,
      ...(state.meetReady ? { hangoutLink: "https://meet.google.com/fixture" } : {}),
    });
  }

  return respond(response, { error: "Unexpected fixture request." }, 404);
}
