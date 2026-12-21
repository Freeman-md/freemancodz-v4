import {
  ease,
  handoffElement,
  measureHandoff,
  mix,
  progress,
  setHandoffOpacity,
} from "../handoff-motion";
import { shoppingSteps } from "./shopping-story";

export function showText(node: HTMLElement, value: string) {
  if (node.textContent !== value) {
    node.textContent = value;
  }
}

export function shoppingPointer(stage: HTMLElement, shots: HTMLElement[]) {
  const pointer = handoffElement(stage, ".sw-pointer");

  const clicks = shoppingSteps.map(({ clicks = [] }, index) =>
    clicks.map((click) => ({
      ...click,
      node: handoffElement(shots[index], `[data-press-target="${click.key}"]`),
    })),
  );

  let pressed: HTMLElement | null = null;

  return (index: number, time: number, still: boolean) => {
    const click = still
      ? undefined
      : clicks[index].find(({ entry, press }) => time >= entry && time < press + 0.21);

    const target = click && time >= click.press && time < click.press + 0.13 ? click.node : null;

    if (target !== pressed) {
      pressed?.removeAttribute("data-pressed");
      target?.setAttribute("data-pressed", "");
      pressed = target;
    }

    pointer.hidden = !click;
    if (!click) {
      return;
    }

    const exit = click.press + 0.21;

    const surface = measureHandoff(stage)(click.node);

    const x = surface.left + surface.width * 0.54;

    const y = surface.top + surface.height * 0.52;

    const amount = ease(time, click.entry, click.press);

    setHandoffOpacity(
      pointer,
      ease(time, click.entry, click.entry + 0.12) * (1 - ease(time, exit - 0.09, exit)),
    );
    pointer.style.transform = `translate(${mix(x - 44, x, amount)}px, ${mix(y + 31, y, amount)}px) scale(${target ? 0.84 : 1})`;
  };
}

export function shoppingDrafts(shots: HTMLElement[]) {
  const drafts = shoppingSteps.map(
    ({ draft }, index) => draft && { ...draft, node: handoffElement(shots[index], "[data-draft]") },
  );

  return (index: number, time: number, still: boolean) => {
    const draft = drafts[index];

    if (!draft) {
      return;
    }

    const typing = !still && time >= draft.start && time < draft.send;

    const count = Math.floor(progress(time, draft.start, draft.stop) * draft.message.length);

    showText(draft.node, typing ? draft.message.slice(0, count) : "Send a message");
    draft.node.toggleAttribute("data-typing", typing);
  };
}

export function shoppingFlight(stage: HTMLElement, shots: HTMLElement[]) {
  const flight = handoffElement(stage, ".sw-flight");

  const label = handoffElement(stage, "[data-flight-label]");

  const photo = handoffElement(stage, ".sw-flight-photo");

  const transfers = shoppingSteps.map(
    ({ transfer }, index) =>
      transfer && {
        ...transfer,
        panels: shots[index].querySelectorAll<HTMLElement>(".sw-app"),
        from: handoffElement(shots[index], `[data-origin="${transfer.key}"]`),
        to: handoffElement(shots[index], `[data-destination="${transfer.key}"]`),
      },
  );

  return (index: number, time: number, still: boolean) => {
    const transfer = transfers[index];

    if (still || !transfer || time < transfer.start || time >= transfer.end) {
      flight.hidden = true;

      return;
    }

    const { start, end, from, to, panels } = transfer;

    const measure = measureHandoff(stage);

    const source = measure(from);

    const destination = measure(to);

    // The app panels determine direction even when adjacent chips sit at different heights.
    const stacked =
      panels[1].getBoundingClientRect().top >= panels[0].getBoundingClientRect().bottom;

    const part = ease(time, start, end);

    const x1 = source.left + (stacked ? source.width / 2 : source.width - 15);

    const y1 = source.top + (stacked ? source.height : source.height / 2);

    const x2 =
      destination.left + (stacked ? destination.width / 2 : Math.min(60, destination.width / 2));

    const y2 = destination.top + (stacked ? 6 : destination.height / 2);

    const x = mix(x1, x2, part);

    const y = mix(y1, y2, part) - Math.sin(Math.PI * part) * (stacked ? 0 : 11);

    photo.hidden = !transfer.photo;
    flight.hidden = false;
    showText(label, transfer.label);
    setHandoffOpacity(flight, ease(time, start, start + 0.13) * (1 - ease(time, end - 0.14, end)));
    flight.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  };
}
