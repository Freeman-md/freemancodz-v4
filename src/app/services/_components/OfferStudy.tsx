import { Check, CircleCheck, KeyRound, Link2, Mail, MessageSquare } from "lucide-react";
import { OfferMark } from "./OfferArt";

export function OfferStudy() {
  return (
    <article className="offer-flow offer-study" aria-labelledby="offer-study-title">
      <h3 id="offer-study-title">Study Abroad</h3>
      <p className="sr-only">
        The intake workflow links a private Drive folder. The adviser publishes the status in
        ClickUp. The student verifies by email and requests the published status in WhatsApp.
      </p>
      <div className="offer-study-map">
        <div className="offer-node offer-case">
          <OfferMark name="clickup" />
          <div>
            <strong>ClickUp</strong>
            <small>Adviser publishes</small>
          </div>
        </div>
        <span className="offer-link offer-folder-link" aria-hidden="true" />
        <div className="offer-node offer-folder">
          <OfferMark name="google-drive" />
          <div>
            <strong>Google Drive</strong>
            <small>Private folder</small>
          </div>
        </div>
        <div className="offer-read" aria-hidden="true">
          <span className="offer-vertical-link" />
          <small>On request</small>
        </div>
        <div className="offer-node offer-chat-status">
          <OfferMark name="whatsapp" />
          <div>
            <strong>WhatsApp</strong>
            <small>Check status</small>
          </div>
        </div>
        <span className="offer-link offer-link-back offer-code-link" aria-hidden="true" />
        <div className="offer-node offer-verify">
          <span className="offer-neutral-mark">
            <Mail aria-hidden="true" />
          </span>
          <div>
            <strong>Email</strong>
            <small>Verification code</small>
          </div>
        </div>
      </div>
      <p className="offer-outcome">
        <Check aria-hidden="true" /> Under review
      </p>
      <span className="offer-flight" aria-hidden="true" hidden>
        <span data-packet="folder" hidden>
          <Link2 aria-hidden="true" />
        </span>
        <span data-packet="code" hidden>
          <KeyRound aria-hidden="true" />
        </span>
        <span data-packet="request" hidden>
          <MessageSquare aria-hidden="true" />
        </span>
        <span data-packet="status" hidden>
          <CircleCheck aria-hidden="true" />
        </span>
      </span>
    </article>
  );
}
