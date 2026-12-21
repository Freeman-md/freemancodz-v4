"use client";

import { useInView } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useWorkflowVisibility } from "./use-workflow-visibility";

type ScenePass = {
  index: number;
  version: number;
  direction: 1 | -1;
  destination: number | null;
  completed: boolean;
};

export function useHandoffPlayback(sceneCount: number) {
  const rail = useRef<HTMLUListElement>(null);

  const inView = useInView(rail, { amount: 0.4 });

  const { motion, pageVisible } = useWorkflowVisibility();

  const [focused, setFocused] = useState(false);

  const [paused, setPaused] = useState(false);

  const [hovered, setHovered] = useState(false);

  const [moving, setMoving] = useState(false);

  const [pass, setPass] = useState<ScenePass>({
    index: 0,
    version: 0,
    direction: 1,
    destination: null,
    completed: false,
  });

  const playing =
    motion && pageVisible && inView && !paused && !moving && pass.destination === null;

  useEffect(() => {
    if (!pass.completed || !playing || focused || hovered) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      setPass((current) => {
        if (current !== pass) {
          return current;
        }

        const direction =
          current.index === 0 ? 1 : current.index === sceneCount - 1 ? -1 : current.direction;

        return { ...current, direction, destination: current.index + direction };
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [focused, hovered, pass, playing, sceneCount]);

  const settle = useCallback((index: number) => {
    setMoving(false);
    setPass((current) => {
      if (index === current.index) {
        return current.destination === null ? current : { ...current, destination: null };
      }

      return {
        ...current,
        index,
        version: current.version + 1,
        completed: false,
        destination: null,
      };
    });
  }, []);

  function complete(index: number, version: number) {
    setPass((current) =>
      current.index === index && current.version === version && !current.completed
        ? { ...current, completed: true }
        : current,
    );
  }

  return {
    rail,
    pass,
    motion,
    playing,
    paused,
    focused,
    complete,
    move: () => setMoving(true),
    settle,
    togglePause: () => setPaused((current) => !current),
    setFocused,
    setHovered,
  };
}
