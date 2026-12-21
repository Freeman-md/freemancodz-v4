import {
  ease,
  handoffElement,
  measureHandoff,
  mix,
  progress,
  setHandoffOpacity as fade,
} from "./handoff-motion";
import {
  rainySearch,
  shopClosed,
  shopClosing,
  shoppingBeats,
  shoppingPointerBeats,
} from "./shopping-timeline";

type ShoppingBeat = (typeof shoppingBeats)[number];

function rise(element: HTMLElement, amount: number, distance: number) {
  fade(element, amount);
  element.style.transform = `translateY(${distance * (1 - amount)}px)`;
}

export function shoppingStoreRenderer(stage: HTMLElement) {
  const windowPanel = handoffElement(stage, ".sa-window");

  const exitCard = handoffElement(stage, ".sa-exit");

  const query = handoffElement(stage, "[data-query]");

  const searchValue = handoffElement(stage, ".sa-search-value");

  const caret = handoffElement(stage, ".sa-caret");

  const question = handoffElement(stage, "[data-question]");

  const views = [...stage.querySelectorAll<HTMLElement>("[data-view]")].map((element) => ({
    element,
    reveals: [...element.querySelectorAll<HTMLElement>("[data-reveal]")],
  }));

  return (shot: ShoppingBeat, time: number, nextStart: number) => {
    const viewName = shot.view === "exit" && time < shopClosed ? "decision" : shot.view;

    const view = views.find(({ element }) => element.dataset.view === viewName);

    views.forEach((item) => {
      item.element.toggleAttribute("hidden", item !== view);
    });
    windowPanel.toggleAttribute("hidden", !view);
    exitCard.toggleAttribute("hidden", shot.view !== "exit");

    if (view) {
      const local = time - (shot.view === "exit" ? shoppingBeats[5].start : shot.start);

      view.reveals.forEach((element, index) => {
        const lead = 0.05 + index * 0.21;

        rise(element, shot.view === "search" ? 1 : ease(local, lead, lead + 0.4), 12);
      });

      const fadeOut =
        shot.view === "exit" || shot.view === "decision"
          ? 0
          : ease(time, nextStart - 0.15, nextStart);

      fade(view.element, 1 - fadeOut);
      view.element.style.transform = `translateY(${shot.view === "city" ? -15 * fadeOut : 0}px)`;
    }

    if (shot.view === "search") {
      const typed = Math.floor(progress(time, 0.34, 2.2) * rainySearch.length);

      const text = typed ? rainySearch.slice(0, typed) : "Search shoes";

      if (query.textContent !== text) {
        query.textContent = text;
      }

      searchValue.classList.toggle("is-empty", typed === 0);

      const blinking = Math.floor((time - 0.34) * 4) % 2 === 0;

      fade(caret, time >= 0.34 && time < 2.83 && blinking ? 1 : 0);
    }

    if (shot.view === "decision" || shot.view === "exit") {
      rise(question, ease(time, 16.06, 16.54), 10);
    }

    const closing = ease(time, shopClosing, shopClosed);

    fade(windowPanel, 1 - closing);
    windowPanel.style.transform = `scale(${mix(1, 0.94, closing)})`;
    stage.toggleAttribute("data-exiting", shot.view === "exit" && time >= 18.87);

    if (shot.view === "exit") {
      const revealed = ease(time, 19.9, 20.42);

      rise(exitCard, revealed, 10);
    }
  };
}

export function shoppingPointerRenderer(stage: HTMLElement) {
  const pointer = handoffElement(stage, ".sa-pointer");

  const beats = shoppingPointerBeats.map((beat) => ({
    ...beat,
    element: handoffElement(stage, `[data-click="${beat.target}"]`),
  }));

  return (time: number) => {
    const beat = beats.find(({ appears, leaves }) => time >= appears && time < leaves);

    pointer.toggleAttribute("hidden", !beat);

    if (!beat) {
      stage.removeAttribute("data-press");

      return;
    }

    const box = measureHandoff(stage)(beat.element);

    const x = box.left + box.width * 0.55;

    const y = box.top + box.height * 0.55;

    const move = ease(time, beat.appears, beat.click);

    const left = mix(x + beat.from[0], x, move);

    const top = mix(y + beat.from[1], y, move);

    const pressed = time >= beat.click && time < beat.click + 0.12;

    if (pressed) {
      stage.dataset.press = beat.target;
    } else {
      stage.removeAttribute("data-press");
    }

    pointer.style.transform = `translate(${left}px, ${top}px) scale(${pressed ? 0.82 : 1})`;
    fade(
      pointer,
      ease(time, beat.appears, beat.appears + 0.15) *
        (1 - ease(time, beat.leaves - 0.06, beat.leaves)),
    );
  };
}
