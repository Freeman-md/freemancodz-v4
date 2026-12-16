import "server-only";

import type { StripeCheckoutClient } from "@/infrastructure/stripe/client";
import type { ShoppingWalkthroughEmailDelivery } from "@/modules/shopping-assistant/public-types";
import { reservationProof, verifyCheckout, type CheckoutPayment } from "./checkout-details";
import { reserveAndInvite, type CheckoutReservationDependencies } from "./checkout-reservation";

type CheckoutFulfilmentDependencies = CheckoutReservationDependencies & {
  stripe: Pick<StripeCheckoutClient, "readPayment" | "refund" | "markFulfilled">;
  legacyEmailDelivery?: Pick<ShoppingWalkthroughEmailDelivery, "payment" | "booking">;
};

export async function fulfilCheckout(
  dependencies: CheckoutFulfilmentDependencies,
  id: string,
  verifiedPayment?: CheckoutPayment,
) {
  const { stripe, calendar, getSecret, now, purpose, legacyEmailDelivery } = dependencies;

  const payment = verifiedPayment ?? (await stripe.readPayment(id));

  if (
    payment.id !== id ||
    payment.metadata?.purpose !== purpose ||
    !payment.matchesMode ||
    !payment.paid ||
    payment.refunded
  ) {
    return;
  }

  const details = verifyCheckout(payment, purpose, getSecret);

  if (!payment.paymentIntent) {
    throw new Error("The walkthrough payment does not match its checkout details.");
  }

  if (payment.refundRequested) {
    await stripe.refund(payment.paymentIntent);

    return;
  }

  if (payment.fulfilled) {
    return;
  }

  const delivery = "delivery" in details ? details.delivery : undefined;

  const branded = delivery ? legacyEmailDelivery : undefined;

  if (delivery && !branded) {
    throw new Error("Branded walkthrough delivery is unavailable.");
  }

  const paymentEmail = {
    intent: payment.paymentIntent,
    createdAt: payment.paymentCreatedAt,
    emails: payment.emails,
  };

  const paymentEmailReady =
    !branded ||
    (await branded.payment(paymentEmail, details, payment.receiptUrl).then(
      () => true,
      () => false,
    ));

  const result = await reserveAndInvite(dependencies, details, {
    sessionId: payment.id,
    eventId: details.eventId,
    branded: Boolean(branded),
  });

  switch (result.status) {
    case "confirmed":
      if (branded && !payment.emails.booking.sent) {
        if (!paymentEmailReady) {
          throw new Error("The walkthrough payment email is pending.");
        }

        const lookup = await calendar.inspectEvent(details.eventId);

        if (
          lookup.status !== "found" ||
          Date.parse(result.startsAt) <= now() ||
          lookup.event.startsAt !== result.startsAt ||
          lookup.event.bookingKey !==
            reservationProof(purpose, getSecret, details.eventId, details, payment.id)
        ) {
          throw new Error("The walkthrough event changed before the booking email.");
        }

        await branded.booking(paymentEmail, details, lookup.event);
      }

      await stripe.markFulfilled(
        payment.paymentIntent,
        purpose === "workflow_assessment" ? result.startsAt : undefined,
      );

      return;
    case "slot_taken":
      await stripe.refund(payment.paymentIntent);

      return;
    default:
      // Stripe will retry until the same event and invitation can be reconciled.
      throw new Error("Walkthrough fulfillment has not settled.");
  }
}
