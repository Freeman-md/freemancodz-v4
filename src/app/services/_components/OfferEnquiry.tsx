import { Check, Mail, Rows3 } from "lucide-react";
import { OfferMark } from "./OfferArt";

export function OfferEnquiry() {
  return (
    <article className="offer-flow offer-enquiry" aria-labelledby="offer-enquiry-title">
      <h3 id="offer-enquiry-title">Enquiry</h3>
      <p className="sr-only">
        The new enquiry from Gmail is written to Google Sheets. Slack alerts the team that it is
        ready for triage.
      </p>
      <div className="offer-enquiry-relay">
        <div className="offer-relay-step">
          <div className="offer-relay-object offer-envelope">
            <OfferMark name="gmail" />
            <span className="offer-ink-lines" aria-hidden="true" />
          </div>
          <div>
            <strong>Gmail</strong>
            <small>New enquiry</small>
          </div>
        </div>
        <span className="offer-link" aria-hidden="true" />
        <div className="offer-relay-step">
          <div className="offer-relay-object offer-spreadsheet">
            <OfferMark name="google-sheets" />
            <span className="offer-sheet-cells" aria-hidden="true" />
          </div>
          <div>
            <strong>Google Sheets</strong>
            <small>Row added</small>
          </div>
        </div>
        <span className="offer-link" aria-hidden="true" />
        <div className="offer-relay-step">
          <div className="offer-relay-object offer-team-message">
            <OfferMark name="slack" />
            <span className="offer-ink-lines" aria-hidden="true" />
          </div>
          <div>
            <strong>Slack</strong>
            <small>Team alerted</small>
          </div>
        </div>
      </div>
      <p className="offer-outcome">
        <Check aria-hidden="true" /> Ready to triage
      </p>
      <span className="offer-flight" aria-hidden="true" hidden>
        <span data-packet="enquiry" hidden>
          <Mail aria-hidden="true" />
        </span>
        <span data-packet="row" hidden>
          <Rows3 aria-hidden="true" />
        </span>
      </span>
    </article>
  );
}
