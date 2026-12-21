"use client";

import {
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export type CarouselNavigation = {
  rail: RefObject<HTMLUListElement | null>;
  destination: number | null;
  onMovement: () => void;
  onSettled: (index: number) => void;
};

function readIndex(list: HTMLUListElement, count: number) {
  const [first, second] = list.children as HTMLCollectionOf<HTMLElement>;

  if (!first || !second) {
    return 0;
  }

  const step = second.offsetLeft - first.offsetLeft;

  return step > 0 ? Math.min(count - 1, Math.max(0, Math.round(list.scrollLeft / step))) : 0;
}

export function useCardCarousel(count: number, playback?: CarouselNavigation) {
  const localRail = useRef<HTMLUListElement>(null);

  const rail = playback?.rail ?? localRail;

  const requested = useRef<number | null>(null);

  const moving = useRef(false);

  const scrollTimer = useRef<number | undefined>(undefined);

  const [active, setActive] = useState(0);

  const destination = playback?.destination;

  const onSettled = playback?.onSettled;

  const browse = useCallback(
    (index: number) => {
      const list = rail.current;

      const card = list?.children.item(index) as HTMLElement | null | undefined;

      const first = list?.firstElementChild as HTMLElement | null | undefined;

      if (!list || !first || !card) {
        return false;
      }

      const left = card.offsetLeft - first.offsetLeft;

      if (Math.abs(list.scrollLeft - left) < 1) {
        return false;
      }

      requested.current = index;
      list.scrollTo({ left });

      return true;
    },
    [rail],
  );

  useEffect(() => {
    if (destination == null || browse(destination)) {
      return;
    }

    const list = rail.current;

    if (list) {
      onSettled?.(readIndex(list, count));
    }
  }, [browse, destination, onSettled, rail, count]);

  useEffect(() => () => window.clearTimeout(scrollTimer.current), []);

  function settle() {
    const list = rail.current;

    if (!list || (!moving.current && requested.current === null)) {
      return;
    }

    window.clearTimeout(scrollTimer.current);
    moving.current = false;
    requested.current = null;
    onSettled?.(readIndex(list, count));
  }

  function readScroll() {
    const list = rail.current;

    if (!list) {
      return;
    }

    setActive(readIndex(list, count));
    if (!playback) {
      return;
    }

    if (!moving.current) {
      moving.current = true;
      playback.onMovement();
    }

    if (!("onscrollend" in list)) {
      window.clearTimeout(scrollTimer.current);
      scrollTimer.current = window.setTimeout(settle, 140);
    }
  }

  function browseManually(index: number) {
    if (browse(index)) {
      playback?.onMovement();
    }
  }

  function onRailKey(event: KeyboardEvent<HTMLUListElement>) {
    if (event.target !== event.currentTarget) {
      return;
    }

    const current = navigationIndex();

    const destinations = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: count - 1,
    };

    if (Object.hasOwn(destinations, event.key)) {
      event.preventDefault();
      browseManually(destinations[event.key as keyof typeof destinations]);
    }
  }

  function navigationIndex() {
    return playback ? (requested.current ?? active) : active;
  }

  return {
    active,
    rail,
    settle,
    readScroll,
    onRailKey,
    previous: () => browseManually(navigationIndex() - 1),
    next: () => browseManually(navigationIndex() + 1),
  };
}
