import { ArrowRight, CalendarCheck2 } from "lucide-react";
import type { ReactNode } from "react";
import { enquiry, slot } from "./story";

const appNames = {
  gmail: "Gmail",
  sheets: "Google Sheets",
  slack: "Slack",
  calendar: "Google Calendar",
};

export function AppBar({
  app,
  context,
  children,
}: {
  app: keyof typeof appNames;
  context?: string;
  children?: ReactNode;
}) {
  return (
    <header className="ea-app-bar">
      <span className={`ea-brand ea-${app}-mark`} aria-hidden="true" />
      <strong>{appNames[app]}</strong>
      {context && <span className="ea-app-context">{context}</span>}
      {children}
    </header>
  );
}

export function Connector({ reveal }: { reveal?: number }) {
  return (
    <div className="ea-connector" data-reveal={reveal} aria-hidden="true">
      <ArrowRight />
    </div>
  );
}

export function TrackerRow({
  children,
  incoming = false,
}: {
  children: ReactNode;
  incoming?: boolean;
}) {
  return (
    <dl
      className="ea-sheet-row"
      data-to={incoming ? "" : undefined}
      data-reveal={incoming ? 1.42 : undefined}
    >
      <div>
        <dt>Contact</dt>
        <dd>Sam Morgan</dd>
      </div>
      <div>
        <dt>Enquiry</dt>
        <dd>{enquiry}</dd>
      </div>
      <div>
        <dt>Status</dt>
        <dd data-final-status={!incoming ? "" : undefined}>{children}</dd>
      </div>
    </dl>
  );
}

export function AvailableSlot({
  className = "",
  ...attributes
}: {
  className?: string;
  "data-reveal"?: number;
  "data-from"?: string;
  "data-source-check"?: string;
}) {
  return (
    <div className={`ea-open-slot ${className}`.trim()} {...attributes}>
      <CalendarCheck2 aria-hidden="true" />
      <div>
        <strong>{slot}</strong>
        <small>Available</small>
      </div>
    </div>
  );
}

export function CalendarSource({ review = false }: { review?: boolean }) {
  return (
    <span
      className="ea-source-chip"
      data-to={review ? undefined : ""}
      data-reveal={review ? undefined : 1.32}
      data-review-source={review ? "" : undefined}
    >
      <span className="ea-brand ea-calendar-mark" aria-hidden="true" />
      Bookings calendar · {slot}
    </span>
  );
}
