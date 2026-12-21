import { Check, FileText, FolderOpen } from "lucide-react";
import { BusinessAppBar, BusinessConnector, DocumentLink } from "./DocumentIllustrations";

export function DocumentReceiptScenes() {
  return (
    <>
      <section
        className="workflow-film-shot bw-shot"
        data-shot=""
        aria-label="File the attachment"
        hidden
      >
        <div className="bw-pair">
          <article className="bw-app bw-gmail bw-compact" data-reveal=".08">
            <BusinessAppBar app="gmail" context="Student reply" />
            <div className="bw-body bw-flow-body">
              <strong>Re: Missing document</strong>
              <DocumentLink data-from="" />
            </div>
          </article>
          <BusinessConnector data-reveal=".45" />
          <article className="bw-app bw-drive" data-reveal=".42">
            <BusinessAppBar app="drive" privateFolder />
            <div className="bw-body bw-flow-body">
              <div className="bw-folder-head">
                <span className="bw-folder-icon">
                  <FolderOpen aria-hidden="true" />
                </span>
                <div>
                  <h3>Student application</h3>
                  <span className="bw-provenance">Case folder</span>
                </div>
              </div>
              <div className="bw-file-line" data-to="" data-reveal="1.78">
                <span className="bw-file-name">
                  <FileText aria-hidden="true" /> Document.pdf
                </span>
                <span className="bw-status bw-positive">
                  <Check aria-hidden="true" /> Saved
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>
      <section
        className="workflow-film-shot bw-shot"
        data-shot=""
        aria-label="Record receipt"
        hidden
      >
        <div className="bw-pair">
          <article className="bw-app bw-drive bw-compact" data-reveal=".07">
            <BusinessAppBar app="drive" privateFolder />
            <div className="bw-body bw-flow-body">
              <strong>Student application</strong>
              <DocumentLink data-from="" />
            </div>
          </article>
          <BusinessConnector data-reveal=".38" />
          <article className="bw-app bw-clickup" data-reveal=".38">
            <BusinessAppBar app="clickup" context="Admissions Cases" />
            <div className="bw-body bw-flow-body">
              <h3>Student application</h3>
              <dl className="bw-record">
                <div>
                  <dt>Case status</dt>
                  <dd>
                    <span className="bw-status bw-pending" data-before-pending="" hidden>
                      Waiting for document
                    </span>
                    <span className="bw-status bw-pending" data-pending-check="">
                      Document check pending
                    </span>
                  </dd>
                </div>
                <div data-to="">
                  <dt>Required document</dt>
                  <dd>
                    <span className="bw-status bw-pending" data-before-receipt="" hidden>
                      Missing
                    </span>
                    <span className="bw-status bw-positive" data-received="">
                      <Check aria-hidden="true" /> Received
                    </span>
                    <DocumentLink data-receipt-link="" />
                  </dd>
                </div>
              </dl>
              <div className="bw-next-action" data-receipt-action="">
                <span>Next action</span>
                <strong>Check Document.pdf</strong>
              </div>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
