import { logger } from "@/infrastructure/logging/logger";
import { assessmentBooking, legacyShoppingBooking, stripeCheckout } from "@/modules/composition";

const MAX_WEBHOOK_BYTES = 128 * 1024;

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");

  const length = Number(request.headers.get("content-length"));

  if (!signature || !request.body || length > MAX_WEBHOOK_BYTES) {
    return new Response(null, { status: 400 });
  }

  const decoder = new TextDecoder();

  const reader = request.body.getReader();

  let bytes = 0;

  let body = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      bytes += value.byteLength;

      if (bytes > MAX_WEBHOOK_BYTES) {
        await reader.cancel();

        return new Response(null, { status: 413 });
      }

      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }

  try {
    const event = stripeCheckout.event(body + decoder.decode(), signature);

    if (event.status === "invalid") {
      return new Response(null, { status: 400 });
    }

    if (event.status === "checkout") {
      const payment = await stripeCheckout.readPayment(event.id);

      if (payment.metadata?.purpose === "workflow_assessment") {
        await assessmentBooking.completeCheckout(event.id, payment);
      } else if (payment.metadata?.purpose === "shopping_walkthrough") {
        await legacyShoppingBooking.completeCheckout(event.id, payment);
      }
    }

    if (event.status === "refund_failed") {
      logger.error("paid_booking.refund_needs_attention");
    }

    return new Response(null, { status: 204 });
  } catch {
    logger.error("paid_booking.payment_fulfillment_pending");

    return new Response(null, { status: 503 });
  }
}
