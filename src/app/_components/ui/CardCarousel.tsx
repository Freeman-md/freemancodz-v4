"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import "./card-carousel.css";

export function CardCarousel({
  children,
  heading,
  id,
  itemLabel,
  titles,
}: {
  children: ReactNode;
  heading: ReactNode;
  id: string;
  itemLabel: string;
  titles: readonly string[];
}) {
  const rail = useRef<HTMLUListElement>(null);

  const [active, setActive] = useState(0);

  function browse(index: number) {
    const list = rail.current;

    const card = list?.children.item(index) as HTMLElement | null | undefined;

    const first = list?.firstElementChild as HTMLElement | null | undefined;

    if (list && first && card) {
      list.scrollTo({ left: card.offsetLeft - first.offsetLeft });
    }
  }

  function readScroll() {
    const list = rail.current;

    if (!list || list.children.length < 2) {
      return;
    }

    const [first, second] = list.children as HTMLCollectionOf<HTMLElement>;

    const step = second.offsetLeft - first.offsetLeft;

    if (step > 0) {
      setActive(Math.min(titles.length - 1, Math.max(0, Math.round(list.scrollLeft / step))));
    }
  }

  function onRailKey(event: KeyboardEvent<HTMLUListElement>) {
    if (event.target !== event.currentTarget) {
      return;
    }

    const destinations = {
      ArrowLeft: active - 1,
      ArrowRight: active + 1,
      Home: 0,
      End: titles.length - 1,
    };

    if (Object.hasOwn(destinations, event.key)) {
      event.preventDefault();
      browse(destinations[event.key as keyof typeof destinations]);
    }
  }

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
              onClick={() => browse(active - 1)}
            >
              <ArrowLeft size={21} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={`Next ${itemLabel}`}
              aria-controls={id}
              aria-disabled={active === titles.length - 1}
              onClick={() => browse(active + 1)}
            >
              <ArrowRight size={21} aria-hidden="true" />
            </button>
            <p className="sr-only" role="status">
              Showing {titles[active]}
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
        onKeyDown={onRailKey}
        onScroll={readScroll}
      >
        {children}
      </ul>
    </>
  );
}
