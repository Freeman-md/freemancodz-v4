import "server-only";

import { createHash, createHmac } from "node:crypto";
import {
  shoppingCheckoutMetadataSchema,
  type ShoppingAvailability,
  type ShoppingBookingInput,
  type ShoppingBookingResult,
  type ShoppingCheckoutStatus,
} from "@/contracts/shopping-assistant-booking.contract";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type { StripeCheckoutClient } from "@/infrastructure/stripe/client";
import type { RateLimitService } from "@/modules/rate-limit/service";
import type { WalkthroughBookingService } from "@/modules/walkthrough-booking";

import type { ShoppingWalkthroughEmailDelivery } from "./email-delivery";

const minute = 60_000;

const title = "Shopping Assistant walkthrough call";

function limitRule(id: string, identifier: string, limit: number, windowMs: number) {
  return { scope: `shopping-assistant:${id}`, identifier, rules: [{ id, limit, windowMs }] };
}

export class ShoppingAssistantBookingService {
  constructor(
    private readonly booking: Pick<
      WalkthroughBookingService,
      "getSlots" | "checkSlot" | "reserve" | "matches" | "sendInvitation"
    >,
    private readonly limits: Pick<RateLimitService, "consumeTogether">,
    private readonly getSecret: () => string,
    private readonly stripe: Pick<
      StripeCheckoutClient,
      "create" | "readPayment" | "refund" | "markFulfilled" | "readFullRefundStatus"
    >,
    private readonly calendar: Pick<GoogleCalendarClient, "inspectEvent">,
    private readonly now = () => Date.now(),
    private readonly brandedEmail?: {
      enabled: () => boolean;
      delivery: Pick<ShoppingWalkthroughEmailDelivery, "payment" | "booking">;
    },
  ) {}

  async getSlots(ip: string, paid: boolean): Promise<ShoppingAvailability> {
    const allowed = await this.allow(limitRule("availability", ip, 20, 10 * minute)).catch(
      () => null,
    );

    if (!allowed) {
      return { status: allowed === null ? "unavailable" : "denied" };
    }

    const slots = await this.booking.getSlots();

    if (!paid) {
      return slots;
    }

    // Give a card payment time to finish before the call.
    const cutoff = this.now() + 45 * minute;

    return {
      ...slots,
      days: slots.days.map((day) => ({
        ...day,
        starts: day.starts.filter((start) => Date.parse(start) > cutoff),
      })),
    };
  }

  async book(
    input: ShoppingBookingInput,
    ip: string,
    amount: number,
    returnUrl: string,
    attemptStartedAt = this.now(),
  ): Promise<ShoppingBookingResult> {
    const allowed = await this.allow(limitRule("submission", ip, 5, 15 * minute)).catch(() => null);

    if (!allowed) {
      return { status: allowed === null ? "unavailable" : "denied" };
    }

    const details = {
      ...input,
      name: input.name.replace(/\s+/g, " "),
      email: input.email.toLowerCase(),
      startsAt: new Date(input.startsAt).toISOString(),
    };

    const allowNewBooking = () =>
      this.allow(
        limitRule("recipient", details.email, 2, 24 * 60 * minute),
        limitRule("global", "public", 4, 60 * minute),
      );

    if (amount === 0) {
      return this.reserveAndInvite(details, null, allowNewBooking);
    }

    const startsAt = Date.parse(details.startsAt);

    const now = this.now();

    // The browser reuses the original attempt time so Stripe retries get the same parameters.
    const checkoutCutoff = Math.min(startsAt - 5 * minute, attemptStartedAt + 40 * minute);

    if (attemptStartedAt > now + 2 * minute || checkoutCutoff < now + 31 * minute) {
      return { status: "invalid_details" };
    }

    if (startsAt <= now + 45 * minute || !(await this.booking.checkSlot(details.startsAt))) {
      return { status: "slot_taken" };
    }

    const slot = await this.findPaidSlot(details);

    if (!slot || slot.event) {
      return { status: "slot_taken" };
    }

    if (!(await allowNewBooking())) {
      return { status: "denied" };
    }

    const delivery = this.brandedEmail?.enabled() ? "resend-v1" : undefined;

    const url = await this.stripe.create({
      attemptId: details.attemptId,
      amount,
      email: details.email,
      returnUrl,
      expiresAt: Math.floor(checkoutCutoff / 1000),
      metadata: {
        ...details,
        purpose: "shopping_walkthrough",
        amount: String(amount),
        eventId: slot.id,
        ...(delivery && { delivery }),
        proof: this.checkoutProof(details, amount, slot.id, delivery),
      },
    });

    return { status: "checkout", url };
  }

  async getCheckoutStatus(id: string, ip: string): Promise<ShoppingCheckoutStatus> {
    if (!(await this.allow(limitRule("checkout-status", ip, 30, minute)))) {
      return "unavailable";
    }

    const payment = await this.stripe.readPayment(id);

    if (
      payment.metadata?.purpose !== "shopping_walkthrough" ||
      !payment.matchesMode ||
      payment.expired
    ) {
      return "unavailable";
    }

    const details = this.verifyCheckout(payment);

    if (!payment.paid || !payment.paymentIntent) {
      return "checking";
    }

    if (payment.fulfilled || payment.refunded || payment.refundRequested) {
      // Dashboard refunds can exist without the marker set by this application.
      const refund = await this.stripe.readFullRefundStatus(payment.paymentIntent, details.amount);

      if (refund === "succeeded") {
        return "refunded";
      }

      if (refund === "pending" || payment.refundRequested) {
        return "refund_pending";
      }
    }

    return payment.fulfilled ? "confirmed" : "payment_received";
  }

  async completeCheckout(id: string) {
    const payment = await this.stripe.readPayment(id);

    if (payment.metadata?.purpose !== "shopping_walkthrough" || !payment.paid || payment.refunded) {
      return;
    }

    const details = this.verifyCheckout(payment);

    if (!payment.paymentIntent) {
      throw new Error("The walkthrough payment does not match its checkout details.");
    }

    if (payment.refundRequested) {
      await this.stripe.refund(payment.paymentIntent);

      return;
    }

    if (payment.fulfilled) {
      return;
    }

    const branded = details.delivery ? this.brandedEmail?.delivery : undefined;

    if (details.delivery && !branded) {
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

    const result = await this.reserveAndInvite(details, {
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

          const lookup = await this.calendar.inspectEvent(details.eventId);

          if (
            lookup.status !== "found" ||
            Date.parse(result.startsAt) <= this.now() ||
            lookup.event.startsAt !== result.startsAt ||
            lookup.event.bookingKey !== this.reservationProof(details.eventId, details, payment.id)
          ) {
            throw new Error("The walkthrough event changed before the booking email.");
          }

          await branded.booking(paymentEmail, details, lookup.event);
        }

        await this.stripe.markFulfilled(payment.paymentIntent);

        return;
      case "slot_taken":
        await this.stripe.refund(payment.paymentIntent);

        return;
      default:
        // Stripe will retry until the same event and invitation can be reconciled.
        throw new Error("Walkthrough fulfillment has not settled.");
    }
  }

  private verifyCheckout(payment: Awaited<ReturnType<StripeCheckoutClient["readPayment"]>>) {
    const details = shoppingCheckoutMetadataSchema.parse(payment.metadata);

    if (
      this.checkoutProof(details, details.amount, details.eventId, details.delivery) !==
      details.proof
    ) {
      throw new Error("The walkthrough checkout cannot be verified.");
    }

    if (payment.currency !== "gbp" || payment.amount !== details.amount) {
      throw new Error("The walkthrough payment does not match its checkout details.");
    }

    return details;
  }

  private async reserveAndInvite(
    { attemptId, name, email, startsAt }: ShoppingBookingInput,
    checkout: { sessionId: string; eventId: string; branded: boolean } | null,
    beforeInsert?: () => Promise<boolean>,
  ) {
    const details = { attemptId, name, email, startsAt };

    const eventId =
      checkout?.eventId ??
      createHash("sha256").update(`shopping-assistant:${attemptId}`).digest("hex");

    const proof = this.reservationProof(eventId, details, checkout?.sessionId ?? null);

    const reservation = { eventId, startsAt, proof };

    const lookup = await this.calendar.inspectEvent(eventId);

    if (checkout && lookup.status === "cancelled") {
      // A replay may resolve the original charge, but only a new checkout may claim a successor ID.
      return { status: "slot_taken" } as const;
    }

    let event = lookup.status === "found" ? lookup.event : null;

    if (checkout && event?.bookingKey === proof && event.startsAt !== startsAt) {
      const invited =
        event.meetReady && event.guests.some((guest) => guest.toLowerCase() === email);

      return {
        status: invited ? "confirmed" : "invitation_pending",
        startsAt: event.startsAt,
      } as const;
    }

    if (!event) {
      const result = await this.booking.reserve(
        reservation,
        {
          title,
          privateDescription: `Name: ${name}\nEmail: ${email}`,
        },
        beforeInsert,
      );

      if (result.status !== "reserved") {
        return { status: result.status };
      }

      event = result.event;
    }

    if (!this.booking.matches(event, reservation)) {
      return { status: checkout ? "slot_taken" : "invalid_details" } as const;
    }

    return this.booking.sendInvitation(
      event,
      reservation,
      email,
      () => !checkout || Date.parse(startsAt) > this.now(),
      !checkout?.branded,
    );
  }

  private async findPaidSlot(details: ShoppingBookingInput) {
    // Use the next identity only after Calendar proves the previous event was cancelled or moved.
    for (let sequence = 0; sequence < 5; sequence++) {
      const id = createHash("sha256")
        .update(`shopping-assistant:paid:${details.startsAt}` + (sequence ? `:${sequence}` : ""))
        .digest("hex");

      const lookup = await this.calendar.inspectEvent(id);

      if (lookup.status === "missing") {
        return { id, event: null } as const;
      }

      if (lookup.status === "found" && lookup.event.startsAt === details.startsAt) {
        return { id, event: lookup.event } as const;
      }
    }

    return null;
  }

  private reservationProof(
    eventId: string,
    { startsAt, name, email }: ShoppingBookingInput,
    paidSessionId: string | null,
  ) {
    return createHmac("sha256", this.getSecret())
      .update(
        JSON.stringify([
          "shopping-assistant",
          eventId,
          startsAt,
          name,
          email,
          ...(paidSessionId ? [paidSessionId] : []),
        ]),
      )
      .digest("hex");
  }

  private checkoutProof(
    { attemptId, startsAt, name, email }: ShoppingBookingInput,
    amount: number,
    eventId: string,
    delivery?: "resend-v1",
  ) {
    return createHmac("sha256", this.getSecret())
      .update(
        JSON.stringify([
          "shopping-walkthrough-checkout",
          eventId,
          attemptId,
          startsAt,
          name,
          email,
          amount,
          "gbp",
          ...(delivery ? [delivery] : []),
        ]),
      )
      .digest("hex");
  }

  private async allow(...checks: ReturnType<typeof limitRule>[]) {
    const decision = await this.limits.consumeTogether(checks);

    return decision.allowed;
  }
}
