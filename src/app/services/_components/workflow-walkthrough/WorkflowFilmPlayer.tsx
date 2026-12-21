"use client";

import { ArrowLeftRight } from "lucide-react";
import type { ReactNode } from "react";
import { WalkthroughControls } from "@/app/_components/walkthrough/WalkthroughControls";
import { filmOrder, films, type FilmStory } from "./film-cases";
import { useFilmPlayback } from "./use-film-playback";

const panelId = "enquiry-walkthrough-scene";

export function WorkflowFilmPlayer({ scenes }: { scenes: Record<FilmStory, ReactNode> }) {
  const playback = useFilmPlayback();

  const {
    stage,
    film,
    story,
    step,
    progress,
    motion,
    paused,
    ended,
    finished,
    select,
    togglePause,
  } = playback;

  return (
    <div className="workflow-film">
      <h2 className="ea-heading" id="enquiry-walkthrough-title">
        <span>Here’s what that looks like for</span>
        <mark>{film.phrase}</mark>
      </h2>
      <div className="workflow-film-context">
        {story === "business" && <p>Study-abroad agency</p>}
      </div>
      <div
        key={story}
        ref={stage}
        className={`workflow-film-stage ${film.stageClass}`}
        id={panelId}
        data-story={story}
        data-active="1"
      >
        {scenes[story]}
      </div>
      <WalkthroughControls
        steps={film.steps}
        active={step}
        panelId={panelId}
        progress={motion ? progress : undefined}
        paused={paused}
        onPause={motion && !finished ? togglePause : undefined}
        onSelect={select}
        onReplay={() => select(0)}
      >
        {(!motion || finished) &&
          filmOrder
            .filter((candidate) => candidate !== story)
            .map((candidate) => (
              <button key={candidate} type="button" onClick={() => select(0, candidate)}>
                <ArrowLeftRight size={15} aria-hidden="true" />
                {films[candidate].title}
              </button>
            ))}
      </WalkthroughControls>
      <p className="sr-only" role="status">
        {ended
          ? film.result
          : `Step ${step + 1} of ${film.steps.length}. ${film.steps[step].label}.`}
      </p>
    </div>
  );
}
