"use client";

import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";

export function WorkflowAnimation({
  scene,
  className,
  label,
  immediate = false,
  cover = false,
  onComplete,
}: {
  scene: string;
  className: string;
  label?: string;
  immediate?: boolean;
  cover?: boolean;
  onComplete?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = host.current;

    if (!container) {
      return;
    }

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    const abort = new AbortController();

    let player: AnimationItem | undefined;

    let active = immediate;

    function syncPlayback() {
      if (!player) {
        return;
      }

      if (preference.matches) {
        player.goToAndStop(0, true);
      } else if (active) {
        player.play();
      } else {
        player.pause();
      }
    }

    const observer = immediate
      ? undefined
      : new IntersectionObserver(
          ([entry]) => {
            active = entry.isIntersecting;
            syncPlayback();
          },
          { threshold: 0.05, rootMargin: "0px 0px 10% 0px" },
        );

    observer?.observe(container);
    preference.addEventListener("change", syncPlayback);

    void Promise.all([
      import("lottie-web"),
      fetch("/images/landing/flow/" + scene + ".json", { signal: abort.signal }).then(
        (response) => {
          if (!response.ok) {
            throw new Error("Could not load workflow illustration.");
          }

          return response.json();
        },
      ),
    ])
      .then(([{ default: lottie }, animationData]) => {
        if (abort.signal.aborted) {
          return;
        }

        player = lottie.loadAnimation({
          container,
          animationData,
          renderer: "svg",
          autoplay: false,
          loop: !onComplete,
          rendererSettings: {
            progressiveLoad: true,
            preserveAspectRatio: cover ? "xMidYMid slice" : "xMidYMid meet",
          },
        });
        player.addEventListener("DOMLoaded", syncPlayback);
        if (onComplete) {
          player.addEventListener("complete", onComplete);
        }
      })
      .catch(() => {
        // The illustration has no effect on the availability of adjacent content or controls.
      });

    return () => {
      abort.abort();
      observer?.disconnect();
      preference.removeEventListener("change", syncPlayback);
      player?.destroy();
    };
  }, [scene, immediate, cover, onComplete]);

  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={"workflow-illustration " + className}
    >
      <div ref={host} className="workflow-illustration-player" />
    </span>
  );
}
