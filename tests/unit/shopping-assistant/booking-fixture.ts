import { WORKFLOW_ASSESSMENT_PRICE_PENCE } from "@/contracts/workflow-assessment.contract";
import type { CalendarEvent } from "@/infrastructure/google-calendar/types";
import { CalendarCheckoutBookingService } from "@/modules/walkthrough-booking/checkout-service";
import {
  CHECKOUT_LINK,
  STRIPE_PAYMENT,
  CHECKOUT_PROOF_FIXTURE,
  issuedShoppingCheckout,
  createBookingFaults,
} from "./booking-fixture-data";
import { createBookingCalendar } from "./booking-fixture-calendar";
import { createBookingEmailDelivery } from "./booking-fixture-email";

export function fixture(
  purpose: "shopping_walkthrough" | "workflow_assessment" = "shopping_walkthrough",
  branded = false,
) {
  const events = new Map<string, CalendarEvent>();

  const cancelled = new Set<string>();

  const fulfilled = new Set<string>();

  const writes: string[] = [];

  const attempts: string[] = [];

  const sessions: {
    attemptId: string;
    amount: number;
    metadata: Record<string, string>;
  }[] = branded ? [issuedShoppingCheckout("resend-v1")] : [];

  const refunds: string[] = [];

  let now = Date.parse("2026-12-09T09:00:00Z");

  const payment = {
    paid: false,
    refunded: false,
    fullRefundPending: false,
    refundRequested: false,
    amount: purpose === "workflow_assessment" ? WORKFLOW_ASSESSMENT_PRICE_PENCE : 500,
    currency: "gbp",
  };

  const diagnostics: unknown[] = [];

  const counts = new Map<string, number>();

  const faults = createBookingFaults();

  const paymentCreatedAt = now / 1000;

  const { emails, messages, emailDelivery } = createBookingEmailDelivery(
    faults,
    diagnostics,
    () => now,
  );

  const calendar = createBookingCalendar({
    events,
    faults,
    writes,
    attempts,
    diagnostics,
    purpose,
  });

  const service = new CalendarCheckoutBookingService(
    calendar,
    {
      async consumeTogether(checks) {
        if (faults.guardUnavailable) {
          throw new Error("Storage unavailable");
        }

        const counters = checks.map(({ scope, identifier, rules: [rule] }) => {
          const key = `${scope}:${identifier}`;

          return { key, count: counts.get(key) ?? 0, limit: rule.limit };
        });

        const blocked = counters.find(({ count, limit }) => count >= limit);

        if (blocked) {
          return {
            allowed: false,
            limit: blocked.limit,
            remaining: 0,
            resetAt: 1,
          };
        }

        for (const { key, count } of counters) {
          counts.set(key, count + 1);
        }

        return { allowed: true };
      },
    },
    () => CHECKOUT_PROOF_FIXTURE,
    {
      async create(request) {
        sessions.push(request);

        return CHECKOUT_LINK;
      },
      async readPayment(id) {
        return {
          ...payment,
          matchesMode: true,
          expired: false,
          emails: structuredClone(emails),
          paymentCreatedAt,
          receiptUrl: "https://pay.stripe.com/receipts/fixture",
          id,
          metadata: sessions[id.endsWith("next") ? 1 : 0]?.metadata ?? null,
          paymentIntent: id.endsWith("next") ? STRIPE_PAYMENT + "_next" : STRIPE_PAYMENT,
          fulfilled: fulfilled.has(id.endsWith("next") ? STRIPE_PAYMENT + "_next" : STRIPE_PAYMENT),
        };
      },
      async readFullRefundStatus() {
        return payment.refunded ? "succeeded" : payment.fullRefundPending ? "pending" : null;
      },
      async markFulfilled(paymentIntent) {
        fulfilled.add(paymentIntent);
      },
      async refund(id) {
        refunds.push(id);
        payment.refunded = true;
      },
    },
    {
      async inspectEvent(id) {
        if (cancelled.has(id)) {
          return { status: "cancelled" };
        }

        const event = events.get(id);

        return event
          ? {
              status: "found",
              event: { ...event, meetReady: !faults.delayedMeet },
            }
          : { status: "missing" };
      },
    },
    () => now,
    purpose,
    branded ? emailDelivery : undefined,
  );

  return {
    service,
    faults,
    writes,
    events,
    counts,
    attempts,
    diagnostics,
    sessions,
    cancelled,
    refunds,
    payment,
    messages,
    emails,
    setNow(value: string) {
      now = Date.parse(value);
    },
  };
}
