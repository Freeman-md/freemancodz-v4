"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { Button } from "@/app/_components/ui/Button";
import type { ShoppingCheckoutStatus } from "@/contracts/shopping-assistant-booking.contract";
import { checkCheckout } from "../actions";

const messages = {
  checking: ["Confirming your payment…", ""],
  payment_received: [
    "Payment received",
    "Your Calendar invite and Google Meet link will arrive shortly.",
  ],
  confirmed: ["Booking confirmed", "We’ve sent your Calendar invite and Google Meet link."],
  refund_pending: [
    "Refund in progress",
    "Your selected time was taken. A full refund is on its way.",
  ],
  refunded: ["Payment refunded", "Your full refund has been issued."],
  unavailable: ["We couldn’t check your booking", "Check your inbox for your invitation."],
} satisfies Record<ShoppingCheckoutStatus, [string, string]>;

function shouldKeepChecking(status: ShoppingCheckoutStatus) {
  return status === "checking" || status === "payment_received" || status === "refund_pending";
}

export function CheckoutStatus({ sessionId, contact }: { sessionId?: string; contact: string }) {
  const [status, setStatus] = useState<ShoppingCheckoutStatus>(
    sessionId ? "checking" : "unavailable",
  );

  const [checking, setChecking] = useState(!!sessionId);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    let active = true;

    let timeout: ReturnType<typeof setTimeout>;

    let remaining = 15;

    async function refresh(id: string) {
      const next = await checkCheckout(id).catch(() => "unavailable" as const);

      if (!active) {
        return;
      }

      setStatus(next);
      remaining -= 1;
      if (remaining && shouldKeepChecking(next)) {
        timeout = setTimeout(() => void refresh(id), 2_000);
      } else {
        setChecking(false);
      }
    }

    void refresh(sessionId);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [sessionId, attempt]);

  function retry() {
    setChecking(true);
    setAttempt((value) => value + 1);
  }

  const [title, description] =
    status === "checking" && !checking
      ? ["Payment confirmation is taking longer", "Check your inbox for your invitation."]
      : messages[status];

  return (
    <section
      id="booking-status"
      className="shopping-checkout-result"
      aria-labelledby="checkout-heading"
    >
      <div className="shopping-checkout-message" role="status">
        {checking && <LoaderCircle aria-hidden="true" className="shopping-checkout-spinner" />}
        {status === "confirmed" && <CheckCircle2 aria-hidden="true" />}
        <h1 id="checkout-heading">{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <div className="shopping-checkout-actions">
        {!checking && sessionId && status !== "confirmed" && status !== "refunded" && (
          <Button type="button" variant="ghost" onClick={retry}>
            Check again
          </Button>
        )}
        <a href={contact} className="case-study-link">
          Contact me for help
        </a>
      </div>
    </section>
  );
}
