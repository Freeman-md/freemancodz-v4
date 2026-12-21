import { animate, useInView, useMotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { WalkthroughControls } from "@/app/_components/walkthrough/WalkthroughControls";
import { OutreachWalkthroughScene } from "./OutreachWalkthroughScenes";
import type { FragmentKind } from "./outreach-example";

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

      <WalkthroughControls
        steps={steps}
        active={index}
        panelId={panelId}
        progress={autoplay ? progress : undefined}
        onSelect={playFrom}
        onPause={
          autoplay && !finished
            ? () => setPlayback((current) => ({ ...current, paused: !current.paused }))
            : undefined
        }
        paused={paused}
        onReplay={() => playFrom(0)}
        replayLabel={autoplay ? "Replay" : "Start over"}
      />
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
