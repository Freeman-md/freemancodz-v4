import { handoffElement, progress } from "../handoff-motion";
import { createFlight } from "../workflow-walkthrough/illustration-motion";
import { createSendCues } from "./motion-cues";
import { reply, slot } from "./story";

export function createEnquiryCues(stage: HTMLElement, shots: HTMLElement[]) {
  const focus = handoffElement(shots[3], ".ea-day-focus");

  const draft = handoffElement(shots[4], "[data-typed-draft]");

  const send = createSendCues(stage, shots[5]);

  const flight = createFlight(stage, shots, [
    [1, 0.64, 1.6, "Sam Morgan"],
    [2, 0.72, 1.66, "Tracker row"],
    [4, 0.63, 1.56, slot],
    [5, 4.96, 5.62, "Sent", ".ea-complete .ea-gmail", "[data-final-status]"],
  ]);

  return (index: number, time: number, still: boolean) => {
    if (index === 3) {
      focus.toggleAttribute("data-focused", still || time >= 0.96);
    }

    if (index === 4) {
      const count = still ? reply.length : Math.floor(reply.length * progress(time, 1.52, 3.28));

      const text = reply.slice(0, count);

      if (draft.textContent !== text) {
        draft.textContent = text;
      }
    }

    send(index, time, still);
    flight(index, time, still);
  };
}
