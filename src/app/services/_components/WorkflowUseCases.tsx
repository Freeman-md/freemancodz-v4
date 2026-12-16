"use client";

import { track } from "@vercel/analytics";
import { ArrowLeft, ArrowRight, RotateCcw, X } from "lucide-react";
import { type UIEvent, useEffect, useRef, useState } from "react";
import { WorkflowUseCaseVisual } from "./WorkflowUseCaseVisuals";
import { cases, WorkflowCaseCard, type WorkflowCase } from "./WorkflowCaseCard";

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
