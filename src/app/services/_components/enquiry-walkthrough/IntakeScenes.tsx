import { Link2, UserRound } from "lucide-react";
import { AppBar, Connector, TrackerRow } from "./AppDetails";
import { enquiry, enquirySteps } from "./story";

export function IntakeScenes() {
  return (
    <>
      <section
        className="workflow-film-shot ea-shot"
        data-shot=""
        aria-label={enquirySteps[0].label}
      >
        <article className="ea-app ea-receive ea-gmail">
          <AppBar app="gmail" context="Inbox" />
          <div className="ea-inbox-row" data-reveal={0.18}>
            <span className="ea-unread" aria-hidden="true" />
            <strong>Sam Morgan</strong>
            <span>New website enquiry</span>
          </div>
          <div className="ea-open-mail" data-reveal={0.92}>
            <div className="ea-mail-person">
              <span className="ea-avatar" aria-hidden="true">
                SM
              </span>
              <div>
                <strong>Sam Morgan</strong>
                <small>Website enquiry</small>
              </div>
            </div>
            <p className="ea-received-copy">{enquiry}</p>
          </div>
        </article>
      </section>

      <section
        className="workflow-film-shot ea-shot"
        data-shot=""
        aria-label={enquirySteps[1].label}
        hidden
      >
        <div className="ea-pair">
          <article className="ea-app ea-gmail ea-compact" data-from="" data-reveal={0.08}>
            <AppBar app="gmail" />
            <div className="ea-body">
              <strong>Sam Morgan</strong>
              <p>{enquiry}</p>
            </div>
          </article>
          <Connector reveal={0.46} />
          <article className="ea-app ea-sheets" data-reveal={0.48}>
            <AppBar app="sheets" context="Enquiries" />
            <TrackerRow incoming>
              <span className="ea-status ea-pending" data-reveal={2.04}>
                Needs reply
              </span>
            </TrackerRow>
          </article>
        </div>
      </section>

      <section
        className="workflow-film-shot ea-shot"
        data-shot=""
        aria-label={enquirySteps[2].label}
        hidden
      >
        <div className="ea-pair">
          <article className="ea-app ea-sheets ea-compact" data-from="" data-reveal={0.06}>
            <AppBar app="sheets" context="Enquiries" />
            <div className="ea-body ea-row-summary">
              <strong>Sam Morgan</strong>
              <span className="ea-status ea-pending">Needs reply</span>
            </div>
          </article>
          <Connector reveal={0.5} />
          <article className="ea-app ea-slack" data-reveal={0.54}>
            <AppBar app="slack" context="Direct message" />
            <div className="ea-body ea-alert">
              <div className="ea-recipient">
                <UserRound aria-hidden="true" />
                <span>To</span> <strong>Bookings adviser</strong>
              </div>
              <div className="ea-slack-message" data-to="" data-reveal={1.46}>
                <strong>Availability enquiry from Sam Morgan</strong>
                <span className="ea-row-link" data-reveal={2.05}>
                  <Link2 aria-hidden="true" /> Open tracker row
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
