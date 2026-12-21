import {
  ease,
  handoffElement,
  measureHandoff,
  mix,
  setHandoffOpacity as fade,
} from "./handoff-motion";
import { offerScenes } from "./offer-timeline";

function rise(element: HTMLElement, progress: number, distance: number) {
  fade(element, progress);
  element.style.transform = progress === 1 ? "" : `translateY(${distance * (1 - progress)}px)`;
}

type Transfer = {
  symbol: string;
  start: number;
  end: number;
  route: HTMLElement;
  direction: "right" | "left" | "up" | "down" | "confirmation";
};

function flightPath(section: HTMLElement, outcome: HTMLElement, { route, direction }: Transfer) {
  const measure = measureHandoff(section);

  const { left, top, width, height } = measure(route);

  const middleX = left + width / 2;

  const middleY = top + height / 2;

  if (direction === "confirmation") {
    const result = measure(outcome);

    return [
      [left + width - 9, top + height - 4],
      [result.left + 6, result.top + result.height / 2],
    ];
  }

  if (direction === "up" || direction === "down") {
    const above = [middleX, top - 5];

    const below = [middleX, top + height + 5];

    return direction === "up" ? [below, above] : [above, below];
  }

  const before = [left - 5, middleY];

  const after = [left + width + 5, middleY];

  return direction === "right" ? [before, after] : [after, before];
}

function offerPacketRenderer(section: HTMLElement, outcome: HTMLElement, transfers: Transfer[]) {
  const packet = handoffElement(section, ".offer-flight");

  const symbols = [...packet.querySelectorAll<HTMLElement>("[data-packet]")];

  let active: Transfer | undefined;

  return (time: number | null) => {
    const transfer =
      time === null ? undefined : transfers.find(({ start, end }) => time >= start && time < end);

    if (transfer !== active) {
      packet.toggleAttribute("hidden", !transfer);
      symbols.forEach((symbol) =>
        symbol.toggleAttribute("hidden", symbol.dataset.packet !== transfer?.symbol),
      );
      active = transfer;
    }

    if (!transfer || time === null) {
      return;
    }

    const [[fromX, fromY], [toX, toY]] = flightPath(section, outcome, transfer);

    const progress = ease(time, transfer.start, transfer.end);

    const left = mix(fromX, toX, progress);

    const top = mix(fromY, toY, progress);

    packet.style.transform = `translate(${left}px, ${top}px) translate(-50%, -50%)`;
    fade(
      packet,
      ease(time, transfer.start, transfer.start + 0.1) *
        (1 - ease(time, transfer.end - 0.13, transfer.end)),
    );
  };
}

export function createOfferFlows(stage: HTMLElement) {
  return [...stage.querySelectorAll<HTMLElement>(".offer-flow")].map((section) => {
    const scene = offerScenes.find(({ group }) => section.matches(group));

    if (!scene) {
      throw new Error("Missing playback cues for this workflow illustration");
    }

    const outcome = handoffElement(section, ".offer-outcome");

    const settled = scene.result + 0.3;

    const reveals = scene.reveals.map(([selector, start]) => ({
      node: handoffElement(section, selector),
      start,
    }));

    const cues = scene.cues.map(([selector, windows]) => {
      const node = handoffElement(section, selector);

      node.setAttribute("data-motion-node", "");

      return { node, windows };
    });

    // Some tool highlights finish just after the result becomes fully visible.
    const end = Math.max(
      settled,
      ...scene.transfers.map(([, , end]) => end),
      ...cues.flatMap(({ windows }) => windows.map(([, end]) => end)),
    );

    const paintPacket = offerPacketRenderer(
      section,
      outcome,
      scene.transfers.map(([symbol, start, end, selector, direction]) => ({
        symbol,
        start,
        end,
        direction,
        route: handoffElement(section, selector),
      })),
    );

    return {
      section,
      end,
      visible: false,
      paint(time: number | null) {
        const result = time === null ? 1 : ease(time, scene.result, settled);

        fade(section, time === null ? 1 : ease(time, 0, 0.24));
        section.style.visibility = time === null || time >= 0 ? "visible" : "hidden";
        for (const { node, start } of reveals) {
          const amount = time === null ? 1 : ease(time, start, start + 0.24);

          fade(node, amount);
          node.style.visibility = amount > 0 ? "visible" : "hidden";
        }

        outcome.style.visibility = result > 0 ? "visible" : "hidden";
        rise(outcome, result, 4);
        cues.forEach(({ node, windows }) => {
          const intensity =
            time === null
              ? 0
              : Math.max(
                  ...windows.map(
                    ([start, end]) =>
                      ease(time, start, start + 0.15) * (1 - ease(time, end - 0.18, end)),
                  ),
                );

          node.style.setProperty("--offer-active", `${intensity * 86}%`);
        });
        paintPacket(time);
      },
    };
  });
}
