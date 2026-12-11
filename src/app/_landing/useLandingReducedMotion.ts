"use client";

import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const preference = matchMedia(query);

  preference.addEventListener("change", onChange);

  return () => preference.removeEventListener("change", onChange);
}

export function useLandingReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => false,
  );
}
