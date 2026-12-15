"use client";

import { track } from "@vercel/analytics";
import { useInView } from "framer-motion";
import { ArrowLeft, ArrowRight, Maximize2, RotateCcw, X } from "lucide-react";
import { type UIEvent, useEffect, useRef, useState } from "react";
import { WorkflowUseCaseVisual, type WorkflowUseCaseKind } from "./WorkflowUseCaseVisuals";

const cases = [
  {
    kind: "enquiries",
    title: "Enquiry processing",
    summary: "Gather what’s missing and hand your team a brief they can act on.",
    detail:
      "A website enquiry comes in. The workflow asks when the customer wants to launch, then gives the team a brief and suggests a call to agree the scope.",
  },
  {
    kind: "delivery",
    title: "Service delivery and operations",
    summary: "Keep applications moving with document tracking and timely reminders.",
    detail:
      "A study-abroad application is waiting on a transcript. The workflow sends a reminder, records the upload and lets the adviser know the application is ready for review.",
  },
  {
    kind: "shopping",
    title: "Shopping assistance",
    summary: "Help customers find a product that fits and see why it suits them.",
    detail:
      "A customer needs a rain-resistant commuting bag under £80 that fits a 15-inch laptop. The workflow narrows the options and explains why the £65 bag fits.",
  },
] as const satisfies readonly {
  kind: WorkflowUseCaseKind;
  title: string;
  summary: string;
  detail: string;
}[];

type WorkflowCase = (typeof cases)[number];

function WorkflowCaseCard({
  item,
  onExpand,
}: {
  item: WorkflowCase;
  onExpand: (item: WorkflowCase, trigger: HTMLButtonElement) => void;
}) {
  const preview = useRef<HTMLDivElement>(null);

  const hasEntered = useInView(preview, { amount: 0.6, once: true });

  return (
    <li className="workflow-case-card">
      <div ref={preview} className="workflow-case-preview">
        <WorkflowUseCaseVisual kind={item.kind} animate={hasEntered} />
      </div>
      <div className="workflow-case-caption">
        <div>
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
        </div>
        <button
          type="button"
          className="workflow-case-expand"
          aria-haspopup="dialog"
          aria-label={`View demo for ${item.title}`}
          onClick={(event) => onExpand(item, event.currentTarget)}
        >
          <Maximize2 size={17} aria-hidden="true" />
          <span>View demo</span>
        </button>
      </div>
    </li>
  );
}

export function WorkflowUseCases() {
  const rail = useRef<HTMLUListElement>(null);

  const dialog = useRef<HTMLDialogElement>(null);

  const opener = useRef<HTMLButtonElement | null>(null);

  const [active, setActive] = useState(0);

  const [expanded, setExpanded] = useState<WorkflowCase | null>(null);

  const [run, setRun] = useState(0);

  useEffect(() => {
    if (expanded && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, [expanded]);

  function browse(index: number) {
    const list = rail.current;

    const card = list?.children[index] as HTMLElement | undefined;

    const first = list?.firstElementChild as HTMLElement | null | undefined;

    if (!list || !card || !first) {
      return;
    }

    list.scrollTo({ left: card.offsetLeft - first.offsetLeft });
  }

  function readScroll(event: UIEvent<HTMLUListElement>) {
    const list = event.currentTarget;

    const [first, second] = list.children as HTMLCollectionOf<HTMLElement>;

    const step = second.offsetLeft - first.offsetLeft;

    if (step > 0) {
      setActive(Math.min(cases.length - 1, Math.max(0, Math.round(list.scrollLeft / step))));
    }
  }

  function showDemo(item: WorkflowCase, trigger: HTMLButtonElement) {
    opener.current = trigger;
    setRun(0);
    setExpanded(item);
    track("workflow_demo_opened", { useCase: item.kind });
  }

  function closeDemo() {
    setExpanded(null);
    opener.current?.focus({ preventScroll: true });
  }

  return (
    <section
      className="workflow-cases site-full-bleed"
      id="other-workflows"
      aria-labelledby="workflow-cases-heading"
    >
      <header className="workflow-cases-header site-content">
        <h2 id="workflow-cases-heading">But what if finding customers isn’t your problem?</h2>
        <div className="workflow-cases-controls" role="group" aria-label="Browse workflow examples">
          <button
            type="button"
            aria-label="Previous use case"
            aria-controls="workflow-use-cases-list"
            aria-disabled={active === 0}
            onClick={() => browse(active - 1)}
          >
            <ArrowLeft size={21} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next use case"
            aria-controls="workflow-use-cases-list"
            aria-disabled={active === cases.length - 1}
            onClick={() => browse(active + 1)}
          >
            <ArrowRight size={21} aria-hidden="true" />
          </button>
          <p className="sr-only" role="status">
            Showing {cases[active].title}
          </p>
        </div>
      </header>

      <ul
        id="workflow-use-cases-list"
        ref={rail}
        className="workflow-cases-rail"
        onScroll={readScroll}
      >
        {cases.map((item) => (
          <WorkflowCaseCard key={item.kind} item={item} onExpand={showDemo} />
        ))}
      </ul>

      <dialog
        ref={dialog}
        className="workflow-case-dialog"
        aria-labelledby="workflow-case-dialog-title"
        aria-describedby="workflow-case-dialog-description"
        onClose={closeDemo}
      >
        {expanded && (
          <>
            <header className="workflow-case-dialog-header">
              <h3 id="workflow-case-dialog-title">{expanded.title}</h3>
              <form method="dialog">
                <button
                  type="submit"
                  className="workflow-case-dialog-close"
                  aria-label="Close demo"
                >
                  <X size={22} aria-hidden="true" />
                </button>
              </form>
            </header>
            <WorkflowUseCaseVisual key={run} kind={expanded.kind} animate />
            <footer className="workflow-case-dialog-footer">
              <p id="workflow-case-dialog-description">{expanded.detail}</p>
              <button
                type="button"
                className="workflow-case-replay"
                onClick={() => setRun((current) => current + 1)}
              >
                <RotateCcw size={16} aria-hidden="true" /> Replay
              </button>
            </footer>
          </>
        )}
      </dialog>
    </section>
  );
}
