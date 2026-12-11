"use client";

import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY } from "@/app/_config/theme";
import "./theme-toggle.css";

function applyPreference(value: string | null) {
  const root = document.documentElement;

  const theme = value === "light" ? "light" : "dark";

  if (root.dataset.theme !== theme) {
    root.dataset.theme = theme;
  }
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  try {
    // A streamed fallback can replace the root theme attribute after the initial script runs.
    applyPreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    // Storage can be unavailable even when the switch works for the current page.
  }

  function syncPreference(event: StorageEvent) {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      applyPreference(event.newValue);
    }
  }

  window.addEventListener("storage", syncPreference);

  return () => {
    observer.disconnect();
    window.removeEventListener("storage", syncPreference);
  };
}

function getSnapshot() {
  return document.documentElement.dataset.theme === "dark";
}

function getServerSnapshot() {
  return true;
}

export function ThemeToggle() {
  const isDark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggleTheme() {
    const theme = isDark ? "light" : "dark";

    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Switching still works when a browser blocks preference storage.
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-label="Dark mode"
      aria-checked={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="site-theme-toggle"
      onClick={toggleTheme}
    />
  );
}
