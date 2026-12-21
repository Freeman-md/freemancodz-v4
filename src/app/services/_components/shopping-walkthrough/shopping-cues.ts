import { ease, handoffElement, mix } from "../handoff-motion";
import { reveal } from "../workflow-walkthrough/illustration-motion";
import { shoppingDrafts, shoppingFlight, shoppingPointer, showText } from "./shopping-motion";

function basketCue(shot: HTMLElement) {
  const empty = handoffElement(shot, "[data-basket-empty]");

  const fill = handoffElement(shot, "[data-basket-fill]");

  const count = handoffElement(shot, "[data-basket-count]");

  const added = handoffElement(shot, "[data-added]");

  const action = handoffElement(shot, '[data-press-target="basket"]');

  return (time: number, still: boolean) => {
    const arrived = still || time >= 3.6;

    empty.hidden = arrived;
    fill.hidden = !arrived;
    added.hidden = !arrived;
    action.hidden = arrived;
    showText(count, arrived ? "1 item" : "0 items");
    if (arrived) {
      const visible = still ? 1 : ease(time, 3.6, 3.94);

      reveal(fill, visible, 6);
      reveal(added, visible, 3);
    }
  };
}

function checkoutCue(shot: HTMLElement) {
  const review = handoffElement(shot, "[data-unpaid]");

  const confirmed = handoffElement(shot, "[data-confirmation]");

  const check = handoffElement(shot, ".sw-confirmed-icon");

  const paid = handoffElement(shot, "[data-paid]");

  const action = handoffElement(shot, '[data-press-target="pay"]');

  return (time: number, still: boolean) => {
    const done = still || time >= 2.66;

    review.hidden = done;
    action.hidden = done;
    confirmed.hidden = !done;
    paid.hidden = !done;
    if (done) {
      const visible = still ? 1 : ease(time, 2.66, 3.04);

      const scale = mix(0.69, 1, visible) + 0.15 * Math.sin(Math.PI * visible);

      reveal(confirmed, visible, 6);
      reveal(paid, still ? 1 : ease(time, 2.91, 3.18), 3);
      check.style.transform = `scale(${scale})`;
    }
  };
}

export function createShoppingCues(stage: HTMLElement, shots: HTMLElement[]) {
  const draft = shoppingDrafts(shots);

  const basket = basketCue(shots[4]);

  const checkout = checkoutCue(shots[5]);

  const pointer = shoppingPointer(stage, shots);

  const flight = shoppingFlight(stage, shots);

  return (index: number, time: number, still: boolean) => {
    draft(index, time, still);
    if (index === 4) {
      basket(time, still);
    }

    if (index === 5) {
      checkout(time, still);
    }

    pointer(index, time, still);
    flight(index, time, still);
  };
}
