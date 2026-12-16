import "server-only";

import type {
  ShoppingAvailability,
  ShoppingBookingResult,
  ShoppingCheckoutStatus,
} from "@/contracts/shopping-assistant-booking.contract";
import {
  WORKFLOW_ASSESSMENT_PRICE_PENCE,
  type WorkflowAssessmentReceipt,
} from "@/contracts/workflow-assessment.contract";
import type { GoogleCalendarClient } from "@/infrastructure/google-calendar/client";
import type { StripeCheckoutClient } from "@/infrastructure/stripe/client";
import type { RateLimitService } from "@/modules/rate-limit/public-types";
import type { ShoppingWalkthroughEmailDelivery } from "@/modules/shopping-assistant/public-types";
import {
  checkoutProof,
  offers,
  type BookingPurpose,
  type CheckoutBookingInput,
  type CheckoutPayment,
} from "./checkout-details";
import { fulfilCheckout } from "./checkout-fulfilment";
import { readCheckoutReceipt } from "./checkout-receipt";
import { findPaidSlot, reserveAndInvite } from "./checkout-reservation";
import type { WalkthroughBookingService } from "./service";

const minute = 60_000;

export class CalendarCheckoutBookingService {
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
    private readonly purpose: BookingPurpose = "shopping_walkthrough",
    private readonly legacyEmailDelivery?: Pick<
      ShoppingWalkthroughEmailDelivery,
      "payment" | "booking"
    >,
  ) {}

  async getSlots(ip: string, paid: boolean): Promise<ShoppingAvailability> {
    const allowed = await this.allow(this.limitRule("availability", ip, 20, 10 * minute)).catch(
      () => null,
    );

    if (!allowed) {
      return { status: allowed === null ? "unavailable" : "denied" };
    }

    const slots = await this.booking.getSlots();

    if (!paid && this.purpose === "shopping_walkthrough") {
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
    input: CheckoutBookingInput,
    ip: string,
    amount: number,
    returnUrl: string,
    attemptStartedAt = this.now(),
  ): Promise<ShoppingBookingResult> {
    if (
      this.purpose === "workflow_assessment" &&
      (amount !== WORKFLOW_ASSESSMENT_PRICE_PENCE || !("businessName" in input))
    ) {
      return { status: "invalid_details" };
    }

    const allowed = await this.allow(this.limitRule("submission", ip, 5, 15 * minute)).catch(
      () => null,
    );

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
        this.limitRule("recipient", details.email, 2, 24 * 60 * minute),
        this.limitRule("global", "public", 4, 60 * minute),
      );

    if (amount === 0) {
      return reserveAndInvite(this.checkoutDependencies, details, null, allowNewBooking);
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

    const slot = await findPaidSlot(this.calendar, this.purpose, details.startsAt);

    if (!slot || slot.event) {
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
      expiresAt: Math.floor(checkoutCutoff / 1000),
      metadata: {
        ...details,
        purpose: this.purpose,
        amount: String(amount),
        eventId: slot.id,
        proof: checkoutProof(this.purpose, () => this.getSecret(), details, amount, slot.id),
      },
    });

    return { status: "checkout", url };
  }

  async getCheckoutStatus(id: string, ip: string): Promise<ShoppingCheckoutStatus> {
    return (await this.getReceipt(id, ip)).status;
  }

  async getReceipt(id: string, ip: string): Promise<WorkflowAssessmentReceipt> {
    if (!(await this.allow(this.limitRule("checkout-status", ip, 30, minute)))) {
      return { status: "unavailable" };
    }

    return readCheckoutReceipt(this.checkoutDependencies, id);
  }

  completeCheckout(id: string, verifiedPayment?: CheckoutPayment) {
    return fulfilCheckout(this.checkoutDependencies, id, verifiedPayment);
  }

  private get checkoutDependencies() {
    return {
      booking: this.booking,
      calendar: this.calendar,
      getSecret: () => this.getSecret(),
      now: () => this.now(),
      purpose: this.purpose,
      stripe: this.stripe,
      legacyEmailDelivery: this.legacyEmailDelivery,
    };
  }

  private limitRule(id: string, identifier: string, limit: number, windowMs: number) {
    const { scope } = offers[this.purpose];

    return { scope: `${scope}:${id}`, identifier, rules: [{ id, limit, windowMs }] };
  }

  private async allow(...checks: Parameters<RateLimitService["consumeTogether"]>[0]) {
    const decision = await this.limits.consumeTogether(checks);

    return decision.allowed;
  }
}
