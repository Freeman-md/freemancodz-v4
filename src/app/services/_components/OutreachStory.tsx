"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { outreachImpactDefaults, type OutreachImpactInput } from "./outreach-impact";
import { ScrollOutreachReveal, StackedOutreachReveal } from "./OutreachReveal";
import { ScrollCapabilities, StackedCapabilities } from "./OutreachCapabilities";
import { ScrollConvergence, StackedConvergence } from "./OutreachConvergence";

const sceneQuery = "(prefers-reduced-motion: no-preference)";

function subscribeToScenePreference(onChange: () => void) {
  const media = window.matchMedia(sceneQuery);

  media.addEventListener("change", onChange);

  return () => media.removeEventListener("change", onChange);
}

function useSceneMode() {
  return useSyncExternalStore<"scroll" | "stacked" | "server">(
    subscribeToScenePreference,
    () => (window.matchMedia(sceneQuery).matches ? "scroll" : "stacked"),
    () => "server",
  );
}

export function OutreachStory() {
  const sceneMode = useSceneMode();

  const correctedLandingPosition = useRef(false);

  const [inputs, setInputs] = useState(outreachImpactDefaults);

  useEffect(() => {
    if (sceneMode === "server" || correctedLandingPosition.current) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      correctedLandingPosition.current = true;

      // The scroll scenes expand after hydration and move the offer sections below their initial anchors.
      const id = window.location.hash.slice(1);

      if (sceneMode === "scroll" && (id === "workflow-assessment" || id === "outreach-toolkit")) {
        document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [sceneMode]);

  function onInputChange(input: OutreachImpactInput, value: string) {
    setInputs((previous) => ({ ...previous, [input]: value }));
  }

  const impactEditor = { inputs, onInputChange };

  return sceneMode === "scroll" ? (
    <>
      <ScrollConvergence />
      <ScrollCapabilities />
      <ScrollOutreachReveal {...impactEditor} />
    </>
  ) : (
    <>
      <StackedConvergence />
      <StackedCapabilities />
      <StackedOutreachReveal {...impactEditor} interactive={sceneMode === "stacked"} />
    </>
  );
}
