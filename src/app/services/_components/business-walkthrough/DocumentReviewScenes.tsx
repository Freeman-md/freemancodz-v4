import { Check, UserRound } from "lucide-react";
import {
  BusinessAppBar,
  BusinessConnector,
  DocumentLink,
  Transcript,
} from "./DocumentIllustrations";

export function DocumentReviewScenes() {
  return (
    <>
      <section
        className="workflow-film-shot bw-shot"
        data-shot=""
        aria-label="Check the document"
        hidden
      >
        <div className="bw-pair">
          <article className="bw-app bw-clickup bw-compact" data-reveal=".08">
            <BusinessAppBar app="clickup" />
            <div className="bw-body bw-flow-body">
              <h3>Student application</h3>
              <span className="bw-status bw-pending">Document check pending</span>
              <div className="bw-requested">
                <span>Requested document</span>
                <strong>Academic transcript</strong>
              </div>
              <div className="bw-check-line">
                <DocumentLink data-open-document="" />
                <span className="bw-role">
                  <UserRound aria-hidden="true" /> Adviser
                </span>
              </div>
            </div>
          </article>
          <BusinessConnector data-reveal=".62" />
          <article className="bw-app bw-drive" data-reveal="1.30">
            <BusinessAppBar app="drive" context="Document.pdf" />
            <Transcript />
          </article>
        </div>
      </section>
      <section
        className="workflow-film-shot bw-shot"
        data-shot=""
        aria-label="Move the case to review"
        hidden
      >
        <div className="bw-pair bw-approval" data-approval="" hidden>
          <article className="bw-app bw-clickup bw-compact">
            <BusinessAppBar app="clickup" />
            <div className="bw-body bw-flow-body">
              <h3>Student application</h3>
              <span className="bw-status bw-pending">Document check pending</span>
              <div className="bw-requested">
                <span>Requested document</span>
                <strong>Academic transcript</strong>
              </div>
              <div className="bw-confirm-row">
                <span className="bw-role">
                  <UserRound aria-hidden="true" /> Adviser
                </span>
                <span className="bw-confirm" data-confirm="">
                  Confirm document
                </span>
              </div>
            </div>
          </article>
          <BusinessConnector />
          <article className="bw-app bw-drive">
            <BusinessAppBar app="drive" context="Document.pdf" />
            <Transcript />
          </article>
        </div>

        <article className="bw-app bw-clickup bw-final" data-final-case="">
          <BusinessAppBar app="clickup" context="Admissions Cases" />
          <div className="bw-body bw-flow-body">
            <h3>Student application</h3>
            <dl className="bw-record">
              <div>
                <dt>Case status</dt>
                <dd>
                  <span className="bw-status bw-pending" data-before-review="" hidden>
                    Document check pending
                  </span>
                  <span className="bw-status bw-positive" data-ready="">
                    <Check aria-hidden="true" /> Ready for review
                  </span>
                </dd>
              </div>
              <div>
                <dt>Required document</dt>
                <dd>
                  <span className="bw-status bw-positive">
                    <Check aria-hidden="true" /> Received
                  </span>
                  <DocumentLink />
                </dd>
              </div>
            </dl>
            <div className="bw-next-action" data-final-action="">
              <span>Next action</span>
              <strong>Review application</strong>
            </div>
          </div>
        </article>
      </section>
    </>
  );
}
