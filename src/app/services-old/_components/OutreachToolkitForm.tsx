"use client";

import { useActionState, useState } from "react";
import { Button } from "@/app/_components/ui/Button";
import type { OutreachToolkitSignupStatus } from "@/contracts/outreach-toolkit.contract";

const feedback: Record<OutreachToolkitSignupStatus, string> = {
  idle: "I’ll use your email to send you the toolkit.",
  registered: "You’re on the list. I’ll email you the toolkit when it’s ready.",
  invalid_email: "Enter a valid email address.",
  rate_limited: "Too many attempts. Please try again later.",
  unavailable: "I couldn’t save your signup just now. Please try again.",
};

export function OutreachToolkitForm({
  registerAction,
}: {
  registerAction: (
    previous: OutreachToolkitSignupStatus,
    form: FormData,
  ) => Promise<OutreachToolkitSignupStatus>;
}) {
  const [status, submit, pending] = useActionState(registerAction, "idle", "/services-old");

  const [email, setEmail] = useState("");

  const [edited, setEdited] = useState(false);

  const feedbackStatus = edited || pending ? "idle" : status;

  return (
    <form
      className="outreach-toolkit-form"
      action={submit}
      aria-busy={pending}
      onSubmit={() => setEdited(false)}
    >
      <label htmlFor="outreach-toolkit-email" className="sr-only">
        Your email address
      </label>
      <input
        className="outreach-toolkit-email"
        id="outreach-toolkit-email"
        aria-describedby="outreach-toolkit-feedback"
        aria-invalid={feedbackStatus === "invalid_email" || undefined}
        type="email"
        name="email"
        autoComplete="email"
        placeholder="Your email address"
        maxLength={254}
        required
        readOnly={pending}
        value={email}
        onChange={(event) => {
          setEmail(event.currentTarget.value);
          setEdited(true);
        }}
      />
      <Button className="outreach-toolkit-submit" type="submit" size="lg" disabled={pending}>
        {pending ? "Saving your email…" : "Email me when it’s ready"}
      </Button>
      <p
        className="outreach-toolkit-feedback"
        id="outreach-toolkit-feedback"
        data-status={feedbackStatus}
        role="status"
      >
        {feedback[feedbackStatus]}
      </p>
    </form>
  );
}
