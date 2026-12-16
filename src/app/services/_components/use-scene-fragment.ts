import { useLayoutEffect, useRef } from "react";
import { sceneFragments } from "./scene-fragments";

export function useSceneFragment(mode: "server" | "scroll" | "stacked") {
  const anchoredFragment = useRef<string | null>(null);

  useLayoutEffect(() => {
    const hash = window.location.hash;

    if (mode === "server") {
      if (sceneFragments.has(hash)) {
        const navigation = performance.getEntriesByType("navigation")[0] as
          PerformanceNavigationTiming | undefined;

        if (navigation?.type !== "back_forward") {
          anchoredFragment.current = hash;
        }
      }

      return;
    }

    const root = document.documentElement;

    if (
      mode === "scroll" &&
      anchoredFragment.current === hash &&
      root.dataset.outreachFragmentInterrupted !== hash
    ) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    }

    anchoredFragment.current = null;
    delete root.dataset.outreachFragmentInterrupted;
    window.dispatchEvent(new Event("outreach-scenes-ready"));
  }, [mode]);
}
