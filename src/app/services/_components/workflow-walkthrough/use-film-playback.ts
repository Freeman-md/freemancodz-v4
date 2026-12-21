import { useMotionValue } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useWorkflowVisibility } from "../use-workflow-visibility";
import { filmOrder, films, type FilmStory } from "./film-cases";
import { createFilmPainter, stepStart } from "./film-painter";

const resultHold = 3;

export function useFilmPlayback() {
  const stage = useRef<HTMLDivElement>(null);

  const painter = useRef<ReturnType<typeof createFilmPainter>>(null);

  const elapsed = useRef(0);

  const started = useRef(false);

  const progress = useMotionValue(0);

  const { motion, pageVisible } = useWorkflowVisibility();

  const [inView, setInView] = useState(false);

  const [story, setStory] = useState<FilmStory>("enquiry");

  const [step, setStep] = useState(0);

  const [paused, setPaused] = useState(false);

  const [ended, setEnded] = useState(false);

  const [run, setRun] = useState(0);

  const film = films[story];

  const duration = film.steps[film.steps.length - 1].end;

  const nextStory = filmOrder.at(filmOrder.indexOf(story) + 1);

  const finished = ended && !nextStory;

  const playing = motion && inView && pageVisible && !paused && !finished;

  useEffect(() => {
    const frame = stage.current;

    if (!frame) {
      return;
    }

    const threshold = 0.44;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio >= threshold),
      { threshold },
    );

    observer.observe(frame);

    return () => observer.disconnect();
  }, [story]);

  useLayoutEffect(() => {
    if (stage.current) {
      painter.current = createFilmPainter(stage.current, film.steps, film.cues, film.timing);
    }
  }, [film]);

  useLayoutEffect(() => {
    const paint = painter.current;

    if (!paint) {
      return;
    }

    if (playing) {
      started.current = true;
    }

    const draw = paint;

    const initial = draw(elapsed.current, !motion || !started.current);

    progress.set(initial.part);
    if (!playing) {
      return;
    }

    const stopAt = nextStory ? duration + resultHold : duration;

    let active = initial.index;

    let hasEnded = elapsed.current >= duration;

    let previous = performance.now();

    let frame = requestAnimationFrame(tick);

    function tick(now: number) {
      elapsed.current = Math.min(stopAt, elapsed.current + Math.max(0, now - previous) / 1000);
      previous = now;
      const { index, part } = draw(elapsed.current, false);

      progress.set(part);
      if (active !== index) {
        active = index;
        setStep(index);
      }

      if (!hasEnded && elapsed.current >= duration) {
        hasEnded = true;
        setEnded(true);
      }

      if (elapsed.current < stopAt) {
        frame = requestAnimationFrame(tick);
      } else if (nextStory) {
        elapsed.current = 0;
        started.current = false;
        progress.set(0);
        setStep(0);
        setEnded(false);
        setStory(nextStory);
      }
    }

    return () => cancelAnimationFrame(frame);
  }, [duration, motion, nextStory, playing, progress, run]);

  function select(index: number, nextStory = story) {
    elapsed.current = stepStart(films[nextStory].steps, index);
    started.current = false;
    setStep(index);
    setStory(nextStory);
    setPaused(false);
    setEnded(false);
    setRun((current) => current + 1);
  }

  return {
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
    togglePause: () => setPaused((previous) => !previous),
  };
}
