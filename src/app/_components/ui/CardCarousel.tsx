"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { type CarouselNavigation, useCardCarousel } from "./use-card-carousel";
import "./card-carousel.css";

type CarouselPlayback = CarouselNavigation & {
  toggleMotion?: () => void;
  announce: boolean;
  settledIndex: number;
};

export function CardCarousel({
  children,
  heading,
  id,
  itemLabel,
  titles,
  playback,
}: {
  children: ReactNode;
  heading: ReactNode;
  id: string;
  itemLabel: string;
  titles: readonly string[];
  playback?: CarouselPlayback;
}) {
  const { active, rail, settle, readScroll, onRailKey, previous, next } = useCardCarousel(
    titles.length,
    playback,
  );

  return (
    <>
      <header className="card-carousel-header site-content">
        {heading}
        {titles.length > 1 && (
          <div className="card-carousel-controls" role="group" aria-label={`Browse ${itemLabel}s`}>
            <button
              type="button"
              aria-label={`Previous ${itemLabel}`}
              aria-controls={id}
              aria-disabled={active === 0}
              onClick={previous}
            >
              <ArrowLeft size={21} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={`Next ${itemLabel}`}
              aria-controls={id}
              aria-disabled={active === titles.length - 1}
              onClick={next}
            >
              <ArrowRight size={21} aria-hidden="true" />
            </button>
            <p
              className="sr-only"
              role="status"
              aria-live={playback?.announce === false ? "off" : undefined}
            >
              Showing {titles[playback?.settledIndex ?? active]}
            </p>
          </div>
        )}
      </header>
      <ul
        aria-label={`${itemLabel}s`}
        className="card-carousel-rail"
        id={id}
        ref={rail}
        tabIndex={0}
        aria-keyshortcuts={playback?.toggleMotion ? "Space" : undefined}
        onKeyDown={(event) => {
          if (playback?.toggleMotion && event.key === " " && event.target === event.currentTarget) {
            event.preventDefault();
            if (!event.repeat) {
              playback.toggleMotion();
            }

            return;
          }

          onRailKey(event);
        }}
        onScroll={readScroll}
        onScrollEnd={settle}
      >
        {children}
      </ul>
    </>
  );
}
