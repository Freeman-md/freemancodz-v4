import assert from "node:assert/strict";
import { STRIPE_FIXTURE_CHECKOUT } from "./booking-provider-fixtures.mjs";
import { requestJson, requestText, respond } from "./booking-provider-fixtures.mjs";

export async function bookingPaymentProvider(state, url, request, response) {
  const { pathname } = url;

  if (pathname === "/resend/emails" && request.method === "POST") {
    const message = await requestJson(request);

    const key = request.headers["idempotency-key"];

    if (state.messages.has(key)) {
      assert.deepEqual(state.messages.get(key), message);
    } else {
      state.messages.set(key, message);
    }

    return respond(response, { id: "fixture-message-" + state.messages.size });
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
    state.checkout = {
      id: "cs_test_disposable_fixture",
      url: STRIPE_FIXTURE_CHECKOUT,
      amount: Number(params.get("line_items[0][price_data][unit_amount]")),
      currency: params.get("line_items[0][price_data][currency]"),
      successUrl: params.get("success_url"),
      created: Math.floor(Date.now() / 1000),
      cancelUrl: params.get("cancel_url"),
      metadata,
    };

    return respond(response, state.checkout);
  }

  if (pathname === "/stripe/v1/checkout/sessions/cs_test_disposable_fixture" && state.checkout) {
    return respond(response, {
      id: state.checkout.id,
      metadata: state.checkout.metadata,
      currency: state.checkout.currency,
      mode: "payment",
      status: "complete",
      payment_status: state.paid ? "paid" : "unpaid",
      amount_total: state.checkout.amount,
      livemode: false,
      payment_intent: {
        id: "pi_fixture",
        created: state.checkout.created,
        metadata: {
          ...state.emailMetadata,
          walkthrough_refund: state.refundRequested ? "requested" : "",
          walkthrough_fulfilled: state.fulfilled ? "true" : "",
          booking_purpose: state.bookingPurpose,
          booking_starts_at: state.bookingStartsAt,
        },
        latest_charge: {
          amount_refunded: state.refunds ? state.checkout.amount : 0,
          receipt_url: "https://pay.stripe.com/receipts/fixture",
        },
      },
    });
  }

  if (pathname === "/stripe/v1/payment_intents/pi_fixture" && request.method === "GET") {
    return respond(response, { id: "pi_fixture", metadata: state.emailMetadata });
  }

  if (pathname === "/stripe/v1/payment_intents/pi_fixture" && request.method === "POST") {
    const params = new URLSearchParams(await requestText(request));

    state.refundRequested ||= params.get("metadata[walkthrough_refund]") === "requested";
    state.fulfilled ||= params.get("metadata[walkthrough_fulfilled]") === "true";
    for (const [name, value] of params) {
      const field = /^metadata\[(walkthrough_(?:payment|booking)_email_\w+)\]$/.exec(name)?.[1];

      if (field) {
        state.emailMetadata[field] = value;
      }
    }

    if (
      state.loseEmailMarkerAcknowledgement &&
      params.has("metadata[walkthrough_payment_email_attempt]")
    ) {
      return respond(response, { error: { message: "Lost metadata acknowledgement" } }, 500);
    }

    state.bookingPurpose = params.get("metadata[booking_purpose]") ?? state.bookingPurpose;
    state.bookingStartsAt = params.get("metadata[booking_starts_at]") ?? state.bookingStartsAt;

    return respond(response, { id: "pi_fixture" });
  }

  if (pathname === "/stripe/v1/refunds") {
    const fixtureRefund = {
      status: "succeeded",
      amount: state.checkout?.amount,
      metadata: { purpose: "walkthrough_slot_unavailable" },
    };

    if (request.method === "POST") {
      await requestText(request);
      state.refunds++;

      return respond(response, fixtureRefund);
    }

    return respond(response, {
      object: "list",
      data: state.refunds ? [fixtureRefund] : [],
      has_more: false,
    });
  }

  return respond(response, { error: "Unexpected fixture request." }, 404);
}
