"use client";

import { useInView } from "framer-motion";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { useWorkflowVisibility } from "./use-workflow-visibility";
import { workflowCostGroups } from "./workflow-cost-groups";

function WorkflowCostPass({
  group,
  canAdvance,
  onComplete,
}: {
  group: (typeof workflowCostGroups)[number];
  canAdvance: boolean;
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<"sequence" | "hold" | "complete">("sequence");

  useEffect(() => {
    if (!canAdvance || phase !== "complete") {
      return;
    }

    const frame = requestAnimationFrame(onComplete);

    return () => cancelAnimationFrame(frame);
  }, [canAdvance, onComplete, phase]);

  return (
    <ul
      className="workflow-cost-grid"
      aria-label={`${group.name} consequences`}
      data-holding={phase !== "sequence" ? "" : undefined}
      data-advancing={canAdvance ? "" : undefined}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "workflow-cost-hold") {
          setPhase("complete");
        }
      }}
    >
      {group.costs.map(({ title, detail, illustration, before, after }, slot) => (
        <li
          key={title}
          className="workflow-cost-card"
          style={{ "--workflow-cost-slot": slot } as CSSProperties}
        >
          <div
            className="workflow-cost-icon"
            data-illustration={illustration}
            aria-hidden="true"
            onAnimationEnd={(event) => {
              if (
                slot === group.costs.length - 1 &&
                event.target === event.currentTarget &&
                event.animationName === "workflow-cost-impact"
              ) {
                setPhase((current) => (current === "sequence" ? "hold" : current));
              }
            }}
          >
            {before && <span className="workflow-cost-before">{before}</span>}
            <span className="workflow-cost-after">{after}</span>
          </div>
          <div className="workflow-cost-copy">
            <h3>{title}</h3>
            {detail && <p>{detail}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function WorkflowCosts() {
  const deck = useRef<HTMLDivElement>(null);

  const inView = useInView(deck, { amount: 0.45 });

  const { motion, pageVisible } = useWorkflowVisibility();

  const [{ index, manual, visit }, setSelection] = useState({ index: 0, manual: false, visit: 0 });

  const [hovered, setHovered] = useState(false);

  const [focused, setFocused] = useState(false);

  const [touching, setTouching] = useState(false);

  const engaged = hovered || focused || touching;

  const visible = motion && inView && pageVisible;

  const advance = useCallback(() => {
    setSelection((current) =>
      current.visit === visit
        ? {
            index: (current.index + 1) % workflowCostGroups.length,
            manual: false,
            visit: visit + 1,
          }
        : current,
    );
  }, [visit]);

  return (
    <section
      id="workflow-costs"
      className="workflow-costs site-full-bleed"
      aria-labelledby="workflow-costs-title"
      data-motion={motion ? "" : undefined}
      data-playing={visible && (manual || !engaged) ? "" : undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          setHovered(true);
        }
      }}
      onPointerLeave={() => {
        setHovered(false);
        setTouching(false);
      }}
      onPointerDown={(event) => {
        if (event.pointerType !== "mouse") {
          setTouching(true);
        }
      }}
      onPointerUp={() => setTouching(false)}
      onPointerCancel={() => setTouching(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
        }
      }}
    >
      <div className="site-content">
        <header className="workflow-costs-header">
          <h2 id="workflow-costs-title" className="workflow-section-heading">
            <span>And that</span> <span>costs you.</span>
          </h2>
          <div className="workflow-cost-selector" role="group" aria-label="Consequence groups">
            {workflowCostGroups.map(({ name }, option) => (
              <button
                key={name}
                type="button"
                aria-controls="workflow-cost-results"
                aria-pressed={option === index}
                onClick={() =>
                  setSelection((current) =>
                    current.index === option
                      ? { ...current, manual: true }
                      : { index: option, manual: true, visit: current.visit + 1 },
                  )
                }
              >
                {name}
              </button>
            ))}
          </div>
        </header>
        <div id="workflow-cost-results" ref={deck} aria-live={engaged ? "polite" : "off"}>
          <WorkflowCostPass
            key={`${visit}-${motion}`}
            group={workflowCostGroups[index]}
            canAdvance={visible && !engaged}
            onComplete={advance}
          />
        </div>
      </div>
    </section>
  );
}
