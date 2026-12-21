import { ease, handoffElement, measureHandoff, mix, setHandoffOpacity } from "../handoff-motion";

type Transfer = readonly [
  step: number,
  start: number,
  end: number,
  label: string,
  from?: string,
  to?: string,
];

export function reveal(element: HTMLElement, alpha: number, rise = 8) {
  setHandoffOpacity(element, alpha);
  element.style.visibility = alpha > 0 ? "" : "hidden";
  element.style.transform = alpha === 1 ? "" : `translateY(${rise * (1 - alpha)}px)`;
}

export function createFlight(
  stage: HTMLElement,
  shots: HTMLElement[],
  transfers: readonly Transfer[],
) {
  const flight = handoffElement(stage, ".workflow-film-flight");

  const copy = handoffElement(flight, "[data-flight-copy]");

  const endpoints = transfers.map((transfer) => {
    const [index, , , , from = "[data-from]", to = "[data-to]"] = transfer;

    return {
      index,
      transfer,
      from: handoffElement(shots[index], from),
      to: handoffElement(shots[index], to),
    };
  });

  return (index: number, time: number, still: boolean) => {
    const route = endpoints.find((entry) => entry.index === index);

    if (still || !route || time < route.transfer[1] || time >= route.transfer[2]) {
      flight.hidden = true;

      return;
    }

    const {
      transfer: [, start, end, label],
      from,
      to,
    } = route;

    const bounds = measureHandoff(stage);

    const origin = bounds(from);

    const target = bounds(to);

    const stacked = target.top >= origin.top + origin.height - 1;

    const x1 = origin.left + (stacked ? origin.width * 0.5 : origin.width - 20);

    const y1 = origin.top + (stacked ? origin.height - 10 : origin.height * 0.5);

    const x2 = target.left + (stacked ? target.width * 0.5 : Math.min(34, target.width * 0.22));

    const y2 = target.top + (stacked ? 12 : target.height * 0.5);

    const part = ease(time, start, end);

    const left = mix(x1, x2, part);

    const top = mix(y1, y2, part) - Math.sin(Math.PI * part) * (stacked ? 0 : 8);

    flight.hidden = false;
    if (copy.textContent !== label) {
      copy.textContent = label;
    }

    setHandoffOpacity(flight, ease(time, start, start + 0.12) * (1 - ease(time, end - 0.13, end)));
    flight.style.transform = `translate(${left}px, ${top}px) translate(-50%, -50%)`;
  };
}
