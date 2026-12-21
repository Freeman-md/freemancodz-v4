"use client";

import { useState, useSyncExternalStore } from "react";
import { outreachImpactDefaults, type OutreachImpactInput } from "./outreach-impact";
import { ScrollOutreachReveal, StackedOutreachReveal } from "./OutreachReveal";
import { ScrollCapabilities, StackedCapabilities } from "./OutreachCapabilities";
import { ScrollConvergence, StackedConvergence } from "./OutreachConvergence";
import { useSceneFragment } from "./use-scene-fragment";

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

  const [inputs, setInputs] = useState(outreachImpactDefaults);

  useSceneFragment(sceneMode);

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
