"use client";

import { motion, type MotionValue } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import "./walkthrough-controls.css";

type WalkthroughControlsProps = {
  steps: readonly { label: string }[];
  active: number;
  panelId: string;
  progress?: MotionValue<number>;
  onSelect: (index: number) => void;
  onPause?: () => void;
  paused: boolean;
  onReplay: () => void;
  replayLabel?: string;
  children?: ReactNode;
};

export function WalkthroughControls({
  steps,
  active,
  panelId,
  progress,
  onSelect,
  onPause,
  paused,
  onReplay,
  replayLabel = "Replay",
  children,
}: WalkthroughControlsProps) {
  return (
    <div className="walkthrough-controls" data-animated={Boolean(progress) || undefined}>
      <ol className="walkthrough-steps" aria-label="Walkthrough steps" role="list">
        {steps.map(({ label }, index) => {
          const number = String(index + 1).padStart(2, "0");

          return (
            <li key={index}>
              <button
                className="walkthrough-step"
                type="button"
                aria-label={`${number} ${label}`}
                aria-controls={panelId}
                aria-current={active === index ? "step" : undefined}
                data-complete={index < active || undefined}
                onClick={() => onSelect(index)}
              >
                <span className="walkthrough-step-number">
                  <svg viewBox="0 0 36 36" aria-hidden="true">
                    <circle className="walkthrough-ring-track" cx="18" cy="18" r="16" />
                    {active === index && progress && (
                      <motion.circle
                        className="walkthrough-ring-progress"
                        cx="18"
                        cy="18"
                        r="16"
                        style={{ pathLength: progress }}
                      />
                    )}
                  </svg>
                  {number}
                </span>
                <span className="walkthrough-step-name" aria-hidden="true">
                  <span>{label}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="walkthrough-playback">
        {onPause && (
          <button type="button" onClick={onPause}>
            {paused ? (
              <Play size={15} aria-hidden="true" />
            ) : (
              <Pause size={15} aria-hidden="true" />
            )}
            {paused ? "Resume" : "Pause"}
          </button>
        )}
        <button type="button" onClick={onReplay}>
          <RotateCcw size={15} aria-hidden="true" /> {replayLabel}
        </button>
        {children}
      </div>
    </div>
  );
}
