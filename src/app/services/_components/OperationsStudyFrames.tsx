import { Check, Clock, FolderOpen, Inbox, Mail, Paperclip, Send } from "lucide-react";

export function OperationsStudyFrames() {
  return (
    <>
      <section className="bo-frame" data-case="study" data-frame="1">
        <article className="bo-window">
          <h3>
            <FolderOpen /> Student application
          </h3>
          <div className="bo-row">
            <span>Case status</span>
            <strong className="bo-status bo-waiting">Waiting for document</strong>
          </div>
          <div className="bo-row">
            <span>Required document</span>
            <strong className="bo-status bo-waiting">Missing</strong>
          </div>
        </article>
      </section>
      <section className="bo-frame" data-case="study" data-frame="2">
        <article className="bo-window">
          <h3>
            <Mail /> Email to student
          </h3>
          <div className="bo-note">
            <strong>Missing document</strong>
            <p>Could you send the required document for your application?</p>
          </div>
          <span className="bo-status bo-done">
            <Check /> Sent
          </span>
        </article>
      </section>
      <section className="bo-frame" data-case="study" data-frame="3">
        <article className="bo-window">
          <h3>
            <Inbox /> Adviser inbox
          </h3>
          <div className="bo-note">
            <strong>Student reply</strong>
            <p>Here’s the document for my application.</p>
            <span className="bo-file">
              <Paperclip /> Document.pdf
            </span>
          </div>
        </article>
      </section>
      <section className="bo-frame" data-case="study" data-frame="4">
        <div className="bo-stack">
          <p className="bo-marker">
            <Clock /> Later
          </p>
          <div className="bo-pair">
            <article className="bo-window">
              <h3>
                <Inbox /> Adviser inbox
              </h3>
              <div className="bo-note">
                <strong>Student reply</strong>
                <span className="bo-file">
                  <Paperclip /> Document.pdf
                </span>
              </div>
            </article>
            <article className="bo-window">
              <h3>
                <FolderOpen /> Student application
              </h3>
              <div className="bo-row">
                <span>Case status</span>
                <strong className="bo-status bo-waiting">Waiting for document</strong>
              </div>
              <div className="bo-row">
                <span>Required document</span>
                <strong className="bo-status bo-waiting">Missing</strong>
              </div>
            </article>
          </div>
        </div>
      </section>
      <section className="bo-frame" data-case="study" data-frame="5">
        <article className="bo-window">
          <h3>
            <Mail /> Student follow-up
          </h3>
          <div className="bo-note">
            <strong>Re: Missing document</strong>
            <p>Could you confirm you received my document?</p>
          </div>
          <span className="bo-status">
            <Send /> Sent to adviser
          </span>
        </article>
      </section>
      <section className="bo-frame" data-case="study" data-frame="6">
        <article className="bo-window">
          <h3>
            <FolderOpen /> Student application
          </h3>
          <div className="bo-row">
            <span>Case status</span>
            <strong className="bo-status bo-waiting">Waiting for document</strong>
          </div>
          <div className="bo-row">
            <span>Required document</span>
            <strong className="bo-status bo-waiting">Missing</strong>
          </div>
          <div className="bo-row">
            <span>Application review</span>
            <strong className="bo-status bo-risk">On hold</strong>
          </div>
        </article>
      </section>
    </>
  );
}
