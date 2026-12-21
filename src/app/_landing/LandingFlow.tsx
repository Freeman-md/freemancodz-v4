"use client";

import { useInView } from "framer-motion";
import { FileCheck2, Mail, Table2 } from "lucide-react";
import { useRef } from "react";

export function LandingFlow() {
  const visual = useRef<HTMLDivElement>(null);

  const entered = useInView(visual, { amount: 0.4, once: true });

  return (
    <div
      ref={visual}
      className="landing-flow"
      role="img"
      aria-label="An enquiry arrives, is logged, and becomes a reply ready for review."
      data-animate={entered || undefined}
    >
      <div className="landing-flow-track" aria-hidden="true">
        <div className="landing-flow-line">
          <span className="landing-flow-packet" />
        </div>
        <div className="landing-flow-step">
          <span>
            <Mail />
          </span>
          <strong>Enquiry</strong>
        </div>
        <div className="landing-flow-step">
          <span>
            <Table2 />
          </span>
          <strong>Logged</strong>
        </div>
        <div className="landing-flow-step">
          <span>
            <FileCheck2 />
          </span>
          <strong>Review</strong>
        </div>
      </div>
    </div>
  );
}
