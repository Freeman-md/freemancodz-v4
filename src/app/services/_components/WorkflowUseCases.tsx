"use client";

import { track } from "@vercel/analytics";
import { RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CardCarousel } from "@/app/_components/ui/CardCarousel";
import { WorkflowUseCaseVisual } from "./WorkflowUseCaseVisuals";
import { cases, WorkflowCaseCard, type WorkflowCase } from "./WorkflowCaseCard";

export function WorkflowUseCases() {
  const dialog = useRef<HTMLDialogElement>(null);

  const opener = useRef<HTMLButtonElement | null>(null);

  const [expanded, setExpanded] = useState<WorkflowCase | null>(null);

  const [run, setRun] = useState(0);

  useEffect(() => {
    if (expanded && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, [expanded]);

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
      <CardCarousel
        heading={
          <h2 id="workflow-cases-heading">But what if finding customers isn’t your problem?</h2>
        }
        id="workflow-use-cases-list"
        itemLabel="use case"
        titles={cases.map(({ title }) => title)}
      >
        {cases.map((item) => (
          <WorkflowCaseCard key={item.kind} item={item} onExpand={showDemo} />
        ))}
      </CardCarousel>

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
