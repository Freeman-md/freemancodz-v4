import { ease, progress } from "../handoff-motion";
import { reveal } from "./illustration-motion";

export type FilmSteps = readonly { label: string; end: number }[];

export type SceneCues = (
  stage: HTMLElement,
  shots: HTMLElement[],
) => (index: number, time: number, still: boolean) => void;

export type FilmTiming = {
  enter: number;
  exit: number;
  sceneRise: number;
  reveal: number;
  revealRise: number;
  openOnFirst?: boolean;
};

const standardTiming: FilmTiming = {
  enter: 0.22,
  exit: 0.16,
  sceneRise: 6,
  reveal: 0.3,
  revealRise: 8,
};

export function stepStart(steps: FilmSteps, index: number) {
  return index === 0 ? 0 : steps[index - 1].end;
}

export function createFilmPainter(
  stage: HTMLElement,
  steps: FilmSteps,
  makeCues: SceneCues,
  timing = standardTiming,
) {
  const scenes = [...stage.querySelectorAll<HTMLElement>("[data-shot]")].map((shot) => ({
    shot,
    reveals: [...shot.querySelectorAll<HTMLElement>("[data-reveal]")].map((node) => ({
      node,
      at: Number(node.dataset.reveal),
    })),
  }));

  const cues = makeCues(
    stage,
    scenes.map(({ shot }) => shot),
  );

  let previous = -1;

  return (elapsed: number, still: boolean) => {
    const next = steps.findIndex(({ end }) => elapsed < end);

    const index = next < 0 ? steps.length - 1 : next;

    const start = stepStart(steps, index);

    const end = steps[index].end;

    const time = elapsed - start;

    const { shot, reveals } = scenes[index];

    if (index !== previous) {
      if (previous >= 0) {
        scenes[previous].shot.hidden = true;
      }

      shot.hidden = false;
      stage.dataset.active = String(index + 1);
      previous = index;
    }

    const fadeIn = timing.openOnFirst && index === 0 ? 1 : ease(time, 0, timing.enter);

    const fadeOut = index === steps.length - 1 ? 1 : 1 - ease(elapsed, end - timing.exit, end);

    reveal(shot, still ? 1 : fadeIn * fadeOut, timing.sceneRise);
    for (const { node, at } of reveals) {
      reveal(node, still ? 1 : ease(time, at, at + timing.reveal), timing.revealRise);
    }

    cues(index, time, still);

    return { index, part: still ? 1 : progress(elapsed, start, end) };
  };
}
