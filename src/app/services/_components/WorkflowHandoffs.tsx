"use client";

import { CardCarousel } from "@/app/_components/ui/CardCarousel";
import { EnquiryHandoff } from "./EnquiryHandoff";
import { OperationsHandoff } from "./OperationsHandoff";
import { ShoppingHandoff } from "./ShoppingHandoff";
import { useHandoffPlayback } from "./use-handoff-playback";

const scenarios = [
  {
    id: "enquiry",
    title: "Enquiry processing",
    summary:
      "A sample website enquiry goes from the form to the inbox. Triage, reply and processing are all still pending 24 hours later, with the enquiry still unanswered.",
    Scene: EnquiryHandoff,
  },
  {
    id: "operations",
    title: "Business Operations",
    summary:
      "An adviser receives a document but the application stays on hold. A cabinet workshop cuts a panel from an old drawing and has to remake it. A bakery confirms two cakes for one slot and has to reschedule.",
    Scene: OperationsHandoff,
  },
  {
    id: "shopping",
    title: "Shopping assistance",
    summary:
      "A shopper compares two trainers for a rainy walk to work. The shop leaves their question about keeping their feet dry unanswered, and the shopper leaves with 0 items in their basket.",
    Scene: ShoppingHandoff,
  },
] as const;

const titles = scenarios.map(({ title }) => title);

export function WorkflowHandoffs() {
  const playback = useHandoffPlayback(scenarios.length);

  const { pass } = playback;

  return (
    <section
      id="workflow-handoffs"
      className="workflow-handoffs site-full-bleed"
      aria-labelledby="workflow-handoffs-title"
      aria-roledescription="carousel"
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible")) {
          playback.setFocused(true);
        }
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          playback.setFocused(false);
        }
      }}
    >
      <CardCarousel
        id="workflow-handoff-cards"
        itemLabel="scenario"
        titles={titles}
        heading={
          <h2 id="workflow-handoffs-title" className="workflow-section-heading">
            <span>Every handoff</span> <span>depends on a manual step.</span>
          </h2>
        }
        playback={{
          rail: playback.rail,
          destination: pass.destination,
          settledIndex: pass.index,
          announce: playback.focused || playback.paused || !playback.motion,
          toggleMotion: playback.motion ? playback.togglePause : undefined,
          onMovement: playback.move,
          onSettled: playback.settle,
        }}
      >
        {scenarios.map((scenario, index) => {
          const { id, title, summary } = scenario;

          const active = pass.index === index;

          const animate = active && playback.motion;

          const playing = active && playback.playing;

          const stageKey = active ? pass.version : "still";

          function complete() {
            playback.complete(index, pass.version);
          }

          return (
            <li key={id} aria-current={active ? "true" : undefined} className="handoff-card">
              <div
                className="handoff-frame"
                data-scene={id}
                data-animate={animate ? "" : undefined}
                data-playing={playing ? "" : undefined}
                aria-hidden="true"
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") {
                    playback.setHovered(true);
                  }
                }}
                onPointerLeave={() => playback.setHovered(false)}
              >
                <scenario.Scene
                  key={animate ? stageKey : "still"}
                  animate={animate}
                  playing={playing}
                  onComplete={complete}
                />
              </div>
              <div className="handoff-caption">
                <h3>{title}</h3>
              </div>
              <p className="sr-only">{summary}</p>
            </li>
          );
        })}
      </CardCarousel>
    </section>
  );
}
