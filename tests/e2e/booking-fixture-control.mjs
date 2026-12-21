import assert from "node:assert/strict";
import { issuedAssessment, legacyCheckout } from "./booking-provider-fixtures.mjs";
import { requestJson, respond } from "./booking-provider-fixtures.mjs";

export async function bookingFixtureControl(state, url, request, response) {
  const { pathname } = url;

  if (pathname === "/control" && request.method === "POST") {
    const input = await requestJson(request);

    if (input.reset) {
      state.checkout = null;
      state.paid = false;
      state.refunds = 0;
      state.refundRequested = false;
      state.fulfilled = false;
      state.bookingPurpose = undefined;
      state.bookingStartsAt = undefined;
      state.events.clear();
      state.calls.clear();
      state.writes.length = 0;
      state.messages.clear();
      state.emailMetadata = {};
      state.loseEmailMarkerAcknowledgement = false;
      state.airtableRequests = 0;
      state.busy = [];
      state.meetReady = true;
      state.meetReadsRemaining = 0;
      state.loseAirtableAcknowledgement = false;
      state.loseCalendarAcknowledgement = false;
      state.hideReadback = false;
      state.guestVersionConflict = false;
      state.invitePreconditions = 0;
    }

    if (input.issuedAssessment) {
      assert.equal(state.checkout, null);
      state.checkout = issuedAssessment(input.issuedAssessment);
    }

    if (input.legacyCheckout) {
      assert.equal(state.checkout, null);
      state.checkout = legacyCheckout(input.legacyCheckout);
    }

    state.paid = input.paid ?? state.paid;
    state.loseEmailMarkerAcknowledgement =
      input.loseEmailMarkerAcknowledgement ?? state.loseEmailMarkerAcknowledgement;
    state.busy = input.busy ?? state.busy;
    state.meetReady = input.meetReady ?? state.meetReady;
    state.meetReadsRemaining = input.meetReadsRemaining ?? state.meetReadsRemaining;
    state.loseAirtableAcknowledgement =
      input.loseAirtableAcknowledgement ?? state.loseAirtableAcknowledgement;

    state.loseCalendarAcknowledgement =
      input.loseCalendarAcknowledgement ?? state.loseCalendarAcknowledgement;

    state.guestVersionConflict = input.guestVersionConflict ?? state.guestVersionConflict;

    return respond(response, { ok: true });
  }

  if (pathname === "/control") {
    return respond(response, {
      writes: state.writes,
      airtableRequests: state.airtableRequests,
      invitePreconditions: state.invitePreconditions,
      events: [...state.events.values()].map((event) => ({
        ...event,
        ...(state.meetReady && { hangoutLink: "https://meet.google.com/fixture" }),
      })),
      calls: [...state.calls.values()],
      checkout: state.checkout,
      refunds: state.refunds,
      messages: [...state.messages.values()],
      settlement: {
        fulfilled: state.fulfilled,
        bookingPurpose: state.bookingPurpose,
        bookingStartsAt: state.bookingStartsAt,
      },
    });
  }

  return respond(response, { error: "Unexpected fixture request." }, 404);
}
