import { useSyncExternalStore } from "react";

const motionPreference = "(prefers-reduced-motion: reduce)";

function watchMotionPreference(notify: () => void) {
  const query = window.matchMedia(motionPreference);

  query.addEventListener("change", notify);

  return () => query.removeEventListener("change", notify);
}

function watchVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);

  return () => document.removeEventListener("visibilitychange", notify);
}

export function useWorkflowVisibility() {
  const motion = useSyncExternalStore(
    watchMotionPreference,
    () => !window.matchMedia(motionPreference).matches,
    () => false,
  );

  const pageVisible = useSyncExternalStore(
    watchVisibility,
    () => !document.hidden,
    () => false,
  );

  return { motion, pageVisible };
}
