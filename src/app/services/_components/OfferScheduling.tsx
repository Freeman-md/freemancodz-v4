import { CalendarDays, Check, List, MailCheck } from "lucide-react";
import { OfferMark } from "./OfferArt";

export function OfferScheduling() {
  return (
    <article className="offer-flow offer-scheduling" aria-labelledby="offer-scheduling-title">
      <h3 id="offer-scheduling-title">Scheduling</h3>
      <p className="sr-only">
        A slot selected in the booking form is reserved in Google Calendar and a confirmation is
        sent.
      </p>
      <div className="offer-scheduling-map">
        <div className="offer-booking-slip">
          <div className="offer-shop-label">
            <span className="offer-neutral-mark">
              <List aria-hidden="true" />
            </span>
            <strong>Booking form</strong>
          </div>
          <span className="offer-slot">Tue · 10:30</span>
        </div>
        <span className="offer-link" aria-hidden="true" />
        <div className="offer-calendar">
          <div className="offer-shop-label">
            <OfferMark name="google-calendar" />
            <strong>Google Calendar</strong>
          </div>
          <div className="offer-slot offer-slot-booked">
            <Check aria-hidden="true" /> Tue · 10:30
          </div>
        </div>
      </div>
      <p className="offer-outcome">
        <MailCheck aria-hidden="true" /> Invite sent
      </p>
      <span className="offer-flight" aria-hidden="true" hidden>
        <span data-packet="slot" hidden>
          <CalendarDays aria-hidden="true" />
        </span>
        <span data-packet="invite" hidden>
          <MailCheck aria-hidden="true" />
        </span>
      </span>
    </article>
  );
}
