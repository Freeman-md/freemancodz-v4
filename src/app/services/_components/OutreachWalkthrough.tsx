import { animate, motion, useInView, useMotionValue } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { OutreachWalkthroughScene } from "./OutreachWalkthroughScenes";
import type { FragmentKind } from "./ProspectIllustration";

const steps = [
  {
    kind: "discovery",
    label: "Discover",
    detail: "The brief brings in three independent UK design studios, including Fieldwork Studio.",
    seconds: 4.4,
  },
  {
    kind: "qualification",
    label: "Qualify",
    detail:
      "Common Thread falls outside the target sector and North & Form needs a portfolio check. Fieldwork meets the brief and advances.",
    seconds: 5,
  },
  {
    kind: "research",
    label: "Research",
    detail:
      "Fieldwork’s website says the team has opened a second studio. That gives Amara a specific question about enquiries to respond to.",
    seconds: 4.6,
  },
  {
    kind: "contact",
    label: "Find contacts",
    detail: "The company contact page leads to Amara Okafor’s published work email.",
    seconds: 4.4,
  },
  {
    kind: "message",
    label: "Personalise and send",
    detail:
      "The contact and research come together in an email about enquiries across the two studios. The draft is reviewed before it’s sent.",
    seconds: 5.8,
  },
] as const satisfies readonly {
  kind: FragmentKind;
  label: string;
  detail: string;
  seconds: number;
}[];

const panelId = "outreach-walkthrough-panel";

function WalkthroughPlayer({ autoplay }: { autoplay: boolean }) {
  const frame = useRef<HTMLDivElement>(null);

  const inView = useInView(frame, { amount: 0.35 });

  const progress = useMotionValue(0);

  const [playback, setPlayback] = useState({ index: 0, run: 0, paused: false, finished: false });

  const { index, run, paused, finished } = playback;

  const step = steps[index];

  const playing = autoplay && inView && !paused && !finished;

  useEffect(() => {
    if (!playing) {
      return;
    }

    const clock = animate(progress, 1, {
      duration: step.seconds * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        if (index === steps.length - 1) {
          setPlayback((current) => ({ ...current, finished: true }));
        } else {
          progress.set(0);
          setPlayback((current) => ({ ...current, index: index + 1, run: current.run + 1 }));
        }
      },
    });

    return () => clock.stop();
  }, [playing, index, run, step.seconds, progress]);

  function playFrom(nextIndex: number) {
    progress.stop();
    progress.set(0);
    setPlayback((current) => ({
      index: nextIndex,
      run: current.run + 1,
      paused: false,
      finished: false,
    }));
  }

  return (
    <div
      className="outreach-walkthrough site-content"
      data-animated={autoplay || undefined}
      data-playing={playing || undefined}
      data-step={step.kind}
    >
      <div className="outreach-demo-panel" id={panelId} ref={frame}>
        <h3 className="sr-only">{step.label}</h3>
        <p className="sr-only">{step.detail}</p>
        <OutreachWalkthroughScene key={run} kind={step.kind} />
      </div>

      <div className="outreach-demo-controls">
        <ol className="outreach-demo-steps" aria-label="Walkthrough steps" role="list">
          {steps.map(({ kind, label }, stepIndex) => {
            const active = index === stepIndex;

            return (
              <li key={kind}>
                <button
                  className="outreach-demo-step"
                  type="button"
                  aria-controls={panelId}
                  aria-current={active ? "step" : undefined}
                  data-complete={stepIndex < index || undefined}
                  onClick={() => playFrom(stepIndex)}
                >
                  <span className="outreach-demo-step-number">
                    <svg viewBox="0 0 36 36" aria-hidden="true">
                      <circle className="outreach-demo-ring-track" cx="18" cy="18" r="16" />
                      {active && autoplay && (
                        <motion.circle
                          className="outreach-demo-ring-progress"
                          cx="18"
                          cy="18"
                          r="16"
                          style={{ pathLength: progress }}
                        />
                      )}
                    </svg>
                    {String(stepIndex + 1).padStart(2, "0")}
                  </span>
                  <span className="outreach-demo-step-name">
                    <span>{label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="outreach-demo-playback">
          {autoplay && !finished && (
            <button
              type="button"
              onClick={() => setPlayback((current) => ({ ...current, paused: !current.paused }))}
            >
              {paused ? (
                <Play size={15} aria-hidden="true" />
              ) : (
                <Pause size={15} aria-hidden="true" />
              )}
              {paused ? "Resume" : "Pause"}
            </button>
          )}
          <button type="button" onClick={() => playFrom(0)}>
            <RotateCcw size={15} aria-hidden="true" /> {autoplay ? "Replay" : "Start over"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function OutreachWalkthrough({ mode }: { mode: "autoplay" | "manual" | "static" }) {
  if (mode === "static") {
    return (
      <ol className="outreach-demo-summary site-content" role="list">
        {steps.map(({ kind, label, detail }) => (
          <li key={kind}>
            <h3>{label}</h3>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
    );
  }

  return <WalkthroughPlayer autoplay={mode === "autoplay"} />;
}
