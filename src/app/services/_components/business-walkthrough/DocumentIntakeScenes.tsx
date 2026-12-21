import { Link2, UserRound } from "lucide-react";
import { BusinessAppBar, BusinessConnector, DocumentLink } from "./DocumentIllustrations";

export function DocumentIntakeScenes() {
  return (
    <>
      <section
        className="workflow-film-shot bw-shot"
        data-shot=""
        aria-label="Receive the document"
      >
        <article className="bw-app bw-receive bw-gmail">
          <BusinessAppBar app="gmail" context="Adviser inbox" />
          <div className="bw-inbox-row" data-reveal=".18">
            <span className="bw-unread" aria-hidden="true"></span>
            <strong>Student reply</strong>
            <span>Re: Missing document</span>
          </div>
          <div className="bw-open-mail" data-reveal=".88">
            <div className="bw-mail-person">
              <span className="bw-avatar">
                <UserRound aria-hidden="true" />
              </span>
              <div>
                <strong>Student reply</strong>
                <small>Re: Missing document</small>
              </div>
            </div>
            <p className="bw-received-copy">Here’s the document for my application.</p>
            <DocumentLink data-reveal="1.42" />
          </div>
        </article>
      </section>
      <section
        className="workflow-film-shot bw-shot"
        data-shot=""
        aria-label="Match the application"
        hidden
      >
        <div className="bw-pair">
          <article className="bw-app bw-gmail bw-compact" data-from="" data-reveal=".08">
            <BusinessAppBar app="gmail" />
            <div className="bw-body bw-flow-body">
              <strong>Re: Missing document</strong>
              <DocumentLink />
            </div>
          </article>
          <BusinessConnector data-reveal=".46" />
          <article className="bw-app bw-clickup" data-reveal=".46">
            <BusinessAppBar app="clickup" context="Admissions Cases" />
            <div className="bw-body bw-flow-body">
              <div className="bw-record-head" data-to="" data-reveal="1.28">
                <h3>Student application</h3>
                <span className="bw-provenance">
                  <Link2 aria-hidden="true" /> Linked to the email request
                </span>
              </div>
              <dl className="bw-record" data-reveal="1.72">
                <div>
                  <dt>Case status</dt>
                  <dd>
                    <span className="bw-status bw-pending">Waiting for document</span>
                  </dd>
                </div>
                <div>
                  <dt>Required document</dt>
                  <dd>
                    <span>Academic transcript</span>
                    <span className="bw-status bw-pending">Missing</span>
                  </dd>
                </div>
              </dl>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
