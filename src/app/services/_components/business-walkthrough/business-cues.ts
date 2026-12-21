import { ease, handoffElement, measureHandoff, mix, setHandoffOpacity } from "../handoff-motion";
import { createFlight, reveal } from "../workflow-walkthrough/illustration-motion";

const approvalAt = 1.72;

function paintStatus(
  previous: HTMLElement,
  next: HTMLElement,
  time: number,
  at: number,
  still: boolean,
  duration = 0.26,
) {
  const changed = still || time >= at;

  previous.hidden = changed;
  next.hidden = !changed;
  if (changed) {
    reveal(next, still ? 1 : ease(time, at, at + duration), 4);
  }
}

function receiptCue(shot: HTMLElement) {
  const waiting = handoffElement(shot, "[data-before-pending]");

  const pending = handoffElement(shot, "[data-pending-check]");

  const missing = handoffElement(shot, "[data-before-receipt]");

  const received = handoffElement(shot, "[data-received]");

  const link = handoffElement(shot, "[data-receipt-link]");

  const action = handoffElement(shot, "[data-receipt-action]");

  return (time: number, still: boolean) => {
    paintStatus(missing, received, time, 1.78, still);
    paintStatus(waiting, pending, time, 2.64, still);
    reveal(link, still ? 1 : ease(time, 1.92, 2.18), 4);
    reveal(action, still ? 1 : ease(time, 2.88, 3.19), 5);
  };
}

function approvalCue(shot: HTMLElement) {
  const approval = handoffElement(shot, "[data-approval]");

  const finalCase = handoffElement(shot, "[data-final-case]");

  const pending = handoffElement(shot, "[data-before-review]");

  const ready = handoffElement(shot, "[data-ready]");

  const action = handoffElement(shot, "[data-final-action]");

  const returnAt = 2.48;

  return (time: number, still: boolean) => {
    const returned = still || time >= returnAt;

    approval.hidden = returned;
    finalCase.hidden = !returned;
    if (returned) {
      paintStatus(pending, ready, time, 3.05, still, 0.32);
      reveal(finalCase, still ? 1 : ease(time, returnAt, returnAt + 0.31), 7);
      reveal(action, still ? 1 : ease(time, 3.52, 3.84), 5);
    } else {
      reveal(approval, 1 - ease(time, returnAt - 0.19, returnAt), 7);
    }
  };
}

function pointerCue(stage: HTMLElement) {
  const pointer = handoffElement(stage, ".workflow-film-pointer");

  const openDocument = handoffElement(stage, "[data-open-document]");

  const confirm = handoffElement(stage, "[data-confirm]");

  return (index: number, time: number, still: boolean) => {
    const opening = index === 4;

    const press = opening ? 1.12 : approvalAt;

    const entry = opening ? 0.42 : 0.82;

    const exit = press + 0.23;

    delete stage.dataset.press;
    if (still || (!opening && index !== 5) || time < entry || time >= exit) {
      pointer.hidden = true;

      return;
    }

    const target = measureHandoff(stage)(opening ? openDocument : confirm);

    const x = target.left + target.width * 0.53;

    const y = target.top + target.height * 0.57;

    const part = ease(time, entry, press);

    const pressed = time >= press && time < press + 0.13;

    if (pressed) {
      stage.dataset.press = opening ? "open" : "confirm";
    }

    pointer.hidden = false;
    setHandoffOpacity(
      pointer,
      ease(time, entry, entry + 0.16) * (1 - ease(time, exit - 0.1, exit)),
    );
    pointer.style.transform = `translate(${mix(x - 47, x, part)}px, ${mix(y + 24, y, part)}px) scale(${pressed ? 0.84 : 1})`;
  };
}

export function createBusinessCues(stage: HTMLElement, shots: HTMLElement[]) {
  const receipt = receiptCue(shots[3]);

  const approve = approvalCue(shots[5]);

  const pointer = pointerCue(stage);

  const flight = createFlight(stage, shots, [
    [1, 0.62, 1.52, "Request thread"],
    [2, 0.64, 1.9, "Document.pdf"],
    [3, 0.52, 1.72, "Document.pdf"],
  ]);

  return (index: number, time: number, still: boolean) => {
    if (index === 3) {
      receipt(time, still);
    }

    if (index === 5) {
      approve(time, still);
    }

    flight(index, time, still);
    pointer(index, time, still);
  };
}
