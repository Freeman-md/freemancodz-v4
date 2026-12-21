import { Check, UserRound } from "lucide-react";
import { AppBar, AvailableSlot, CalendarSource, Connector, TrackerRow } from "./AppDetails";
import { enquiry, reply, enquirySteps } from "./story";

export function SendScene() {
  return (
    <section
      className="workflow-film-shot ea-shot"
      data-shot=""
      aria-label={enquirySteps[5].label}
      hidden
    >
      <article className="ea-review-draft ea-app ea-gmail" data-review-draft="" hidden>
        <AppBar app="gmail">
          <span className="ea-app-context" data-review-context="">
            Reply to Sam Morgan
          </span>
        </AppBar>
        <div className="ea-body ea-compose">
          <p className="ea-original-query">{enquiry}</p>
          <p className="ea-draft-copy">{reply}</p>
          <CalendarSource review />
          <AvailableSlot className="ea-source-check" data-source-check="" />
          <div className="ea-draft-footer">
            <span className="ea-adviser">
              <UserRound aria-hidden="true" /> Bookings adviser
            </span>
            <span className="ea-send" data-send="">
              Send
            </span>
            <span className="ea-status ea-positive" data-sent="" hidden>
              <Check aria-hidden="true" /> Sent
            </span>
          </div>
        </div>
      </article>

      <div className="ea-pair ea-complete" data-final-result="">
        <article className="ea-app ea-gmail ea-compact">
          <AppBar app="gmail">
            <span className="ea-status ea-positive">
              <Check aria-hidden="true" /> Sent
            </span>
          </AppBar>
          <div className="ea-body">
            <strong>Reply to Sam Morgan</strong>
            <p>{reply}</p>
          </div>
        </article>
        <Connector />
        <article className="ea-app ea-sheets">
          <AppBar app="sheets" context="Enquiries" />
          <TrackerRow>
            <span className="ea-status ea-pending" data-old-status="" hidden>
              Needs reply
            </span>
            <span className="ea-status ea-positive" data-replied="">
              <Check aria-hidden="true" /> Replied
            </span>
          </TrackerRow>
          <div className="ea-next-action" data-next-action="">
            <span>Next action</span>
            <strong>Await Sam’s reply</strong>
          </div>
        </article>
      </div>
    </section>
  );
}
