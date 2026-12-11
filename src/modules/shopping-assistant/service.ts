import "server-only";

import { createHash, createHmac } from "node:crypto";
import {
  shoppingCheckoutMetadataSchema,
  type ShoppingAvailability,
  type ShoppingBookingInput,
  type ShoppingBookingResult,
} from "@/contracts/shopping-assistant-booking.contract";
import type { StripeCheckoutClient } from "@/infrastructure/stripe/client";
import type { RateLimitService } from "@/modules/rate-limit/service";
import type { WalkthroughBookingService } from "@/modules/walkthrough-booking";

const minute = 60_000;

const title = "Shopping Assistant walkthrough call";

function limitRule(id: string, identifier: string, limit: number, windowMs: number) {
  return { scope: `shopping-assistant:${id}`, identifier, rules: [{ id, limit, windowMs }] };
}

export class ShoppingAssistantBookingService {
  constructor(
    private readonly booking: Pick<
      WalkthroughBookingService,
      "getSlots" | "checkSlot" | "lookup" | "reserve" | "matches" | "sendInvitation"
    >,
    private readonly limits: Pick<RateLimitService, "consumeTogether">,
    private readonly getSecret: () => string,
    private readonly stripe: Pick<StripeCheckoutClient, "create" | "readPayment" | "refund">,
    private readonly now = () => Date.now(),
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

    const checkoutCutoff = startsAt - 5 * minute;

    if (startsAt <= this.now() + 45 * minute || !(await this.booking.checkSlot(details.startsAt))) {
      return { status: "slot_taken" };
    }

    if (!(await allowNewBooking())) {
      return { status: "denied" };
    }

    const url = await this.stripe.create({
      attemptId: details.attemptId,
      amount,
      email: details.email,
      returnUrl,
      expiresAt:
        checkoutCutoff <= this.now() + 24 * 60 * minute
          ? Math.floor(checkoutCutoff / 1000)
          : undefined,
      metadata: {
        ...details,
        purpose: "shopping_walkthrough",
        amount: String(amount),
        proof: this.checkoutProof(details, amount),
      },
    });

    return { status: "checkout", url };
  }

  async completeCheckout(id: string) {
    const payment = await this.stripe.readPayment(id);

    if (payment.metadata?.purpose !== "shopping_walkthrough" || !payment.paid || payment.refunded) {
      return;
    }

    const details = shoppingCheckoutMetadataSchema.parse(payment.metadata);

    if (this.checkoutProof(details, details.amount) !== details.proof) {
      throw new Error("The walkthrough checkout cannot be verified.");
    }

    if (payment.currency !== "gbp" || payment.amount !== details.amount || !payment.paymentIntent) {
      throw new Error("The walkthrough payment does not match its checkout details.");
    }

    if (payment.refundRequested) {
      await this.stripe.refund(payment.paymentIntent);

      return;
    }

    const result = await this.reserveAndInvite(details, payment.id);

    switch (result.status) {
      case "confirmed":
        return;
      case "slot_taken":
        await this.stripe.refund(payment.paymentIntent);

        return;
      default:
        // Stripe will retry until the same event and invitation can be reconciled.
        throw new Error("Walkthrough fulfillment has not settled.");
    }
  }

  private async reserveAndInvite(
    { attemptId, name, email, startsAt }: ShoppingBookingInput,
    paidSessionId: string | null,
    beforeInsert?: () => Promise<boolean>,
  ) {
    // Paid attempts for the same start compete for the same Calendar event ID.
    const eventId = createHash("sha256")
      .update(
        paidSessionId ? `shopping-assistant:paid:${startsAt}` : `shopping-assistant:${attemptId}`,
      )
      .digest("hex");

    const proof = createHmac("sha256", this.getSecret())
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

    const reservation = { eventId, startsAt, proof };

    let event = await this.booking.lookup(eventId);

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
      return { status: paidSessionId ? "slot_taken" : "invalid_details" } as const;
    }

    if (
      paidSessionId &&
      Date.parse(startsAt) <= this.now() &&
      !(event.meetReady && event.guests.includes(email))
    ) {
      // Retry delivery only while the session can still be attended. The failed event stays visible in Stripe.
      return { status: "invitation_pending", startsAt } as const;
    }

    return this.booking.sendInvitation(event, reservation, email);
  }

  private checkoutProof(
    { attemptId, startsAt, name, email }: ShoppingBookingInput,
    amount: number,
  ) {
    return createHmac("sha256", this.getSecret())
      .update(
        JSON.stringify([
          "shopping-walkthrough-checkout",
          attemptId,
          startsAt,
          name,
          email,
          amount,
          "gbp",
        ]),
      )
      .digest("hex");
  }

  private async allow(...checks: ReturnType<typeof limitRule>[]) {
    const decision = await this.limits.consumeTogether(checks);

    return decision.allowed;
  }
}
