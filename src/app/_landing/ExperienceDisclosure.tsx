"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function ExperienceDisclosure({ children }: { children: ReactNode }) {
  const disclosure = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function openExperienceLink() {
      if (window.location.hash === "#experience" && disclosure.current) {
        disclosure.current.open = true;
        disclosure.current.scrollIntoView();
        disclosure.current.querySelector("summary")?.focus({ preventScroll: true });
      }
    }

    openExperienceLink();
    window.addEventListener("hashchange", openExperienceLink);

    return () => window.removeEventListener("hashchange", openExperienceLink);
  }, []);

  return (
    <details id="experience" className="landing-experience" ref={disclosure} tabIndex={-1}>
      <summary>Experience</summary>
      {children}
    </details>
  );
}
