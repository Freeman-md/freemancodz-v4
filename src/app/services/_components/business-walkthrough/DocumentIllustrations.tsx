import { ArrowRight, FileText, LockKeyhole } from "lucide-react";

const apps = { gmail: "Gmail", drive: "Google Drive", clickup: "ClickUp" };

export function BusinessAppBar({
  app,
  context,
  privateFolder = false,
}: {
  app: keyof typeof apps;
  context?: string;
  privateFolder?: boolean;
}) {
  return (
    <header className="bw-app-bar">
      <span className={`bw-brand bw-${app}-mark`} aria-hidden="true" />
      <strong>{apps[app]}</strong>
      {context && <span className="bw-app-context">{context}</span>}
      {privateFolder && (
        <span className="bw-status bw-private">
          <LockKeyhole aria-hidden="true" /> Private
        </span>
      )}
    </header>
  );
}

export function BusinessConnector({ "data-reveal": reveal }: { "data-reveal"?: string }) {
  return (
    <div className="bw-connector" data-reveal={reveal} aria-hidden="true">
      <ArrowRight />
    </div>
  );
}

type DocumentCue = "data-reveal" | "data-from" | "data-receipt-link" | "data-open-document";

export function DocumentLink(cue: Partial<Record<DocumentCue, string>>) {
  return (
    <span className="bw-file-chip" {...cue}>
      <FileText aria-hidden="true" /> Document.pdf
    </span>
  );
}

export function Transcript() {
  return (
    <div className="bw-paper-area">
      <div className="bw-pdf">
        <span className="bw-pdf-fold" aria-hidden="true" />
        <strong>Academic transcript</strong>
        <div className="bw-pdf-lines" aria-hidden="true" />
      </div>
    </div>
  );
}
