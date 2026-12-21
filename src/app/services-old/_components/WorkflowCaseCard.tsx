import { useInView } from "framer-motion";
import { Maximize2 } from "lucide-react";
import { useRef } from "react";
import { WorkflowUseCaseVisual, type WorkflowUseCaseKind } from "./WorkflowUseCaseVisuals";

export const cases = [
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

export type WorkflowCase = (typeof cases)[number];

export function WorkflowCaseCard({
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
