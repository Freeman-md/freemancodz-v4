import { ease, handoffElement, measureHandoff, mix, setHandoffOpacity } from "../handoff-motion";
import { reveal } from "../workflow-walkthrough/illustration-motion";

const sentAt = 2.96;

const trackerAt = 4.63;

const repliedAt = 5.58;

const sendPress = 2.75;

export function createSendCues(stage: HTMLElement, shot: HTMLElement) {
  const review = handoffElement(shot, "[data-review-draft]");

  const context = handoffElement(review, "[data-review-context]");

  const source = handoffElement(review, "[data-review-source]");

  const sourceCheck = handoffElement(review, "[data-source-check]");

  const send = handoffElement(review, "[data-send]");

  const sent = handoffElement(review, "[data-sent]");

  const result = handoffElement(shot, "[data-final-result]");

  const oldStatus = handoffElement(result, "[data-old-status]");

  const replied = handoffElement(result, "[data-replied]");

  const action = handoffElement(result, "[data-next-action]");

  const pointer = handoffElement(stage, ".workflow-film-pointer");

  function paintPointer(active: boolean, time: number) {
    pointer.hidden = !active;
    delete stage.dataset.press;
    if (!active) {
      return;
    }

    const bounds = measureHandoff(stage);

    const sourceBox = bounds(source);

    const sendBox = bounds(send);

    const sourceX = sourceBox.left + sourceBox.width * 0.66;

    const sourceY = sourceBox.top + sourceBox.height * 0.48;

    const sendX = sendBox.left + sendBox.width * 0.53;

    const sendY = sendBox.top + sendBox.height * 0.56;

    const entry = ease(time, 0.4, 1.04);

    const dispatch = ease(time, 2.16, sendPress);

    const x = mix(mix(sourceX - 48, sourceX, entry), sendX, dispatch);

    const y = mix(mix(sourceY + 35, sourceY, entry), sendY, dispatch);

    if (time >= 1.04 && time < 1.17) {
      stage.dataset.press = "calendar";
    }

    if (time >= sendPress && time < sendPress + 0.14) {
      stage.dataset.press = "send";
    }

    setHandoffOpacity(pointer, ease(time, 0.4, 0.57) * (1 - ease(time, 2.88, sentAt)));
    pointer.style.transform = `translate(${x}px, ${y}px) scale(${stage.dataset.press ? 0.82 : 1})`;
  }

  return (index: number, time: number, still: boolean) => {
    if (index !== 5) {
      paintPointer(false, time);

      return;
    }

    const showTracker = still || time >= trackerAt;

    review.hidden = showTracker;
    result.hidden = !showTracker;

    if (showTracker) {
      const updated = still || time >= repliedAt;

      oldStatus.hidden = updated;
      replied.hidden = !updated;
      reveal(result, still ? 1 : ease(time, trackerAt, trackerAt + 0.32));
      if (updated) {
        reveal(replied, still ? 1 : ease(time, repliedAt, repliedAt + 0.26), 4);
      }

      reveal(action, still ? 1 : ease(time, 6.08, 6.37), 4);
    } else {
      const dispatched = time >= sentAt;

      const label = dispatched ? "Sent to Sam Morgan" : "Reply to Sam Morgan";

      if (context.textContent !== label) {
        context.textContent = label;
      }

      review.toggleAttribute("data-sent-reply", dispatched);
      send.hidden = dispatched;
      sent.hidden = !dispatched;
      if (dispatched) {
        reveal(sent, ease(time, sentAt, sentAt + 0.24), 4);
      }

      reveal(sourceCheck, ease(time, 1.12, 1.44) * (1 - ease(time, 2.33, 2.6)), 4);
      reveal(review, 1 - ease(time, trackerAt - 0.18, trackerAt), 7);
    }

    paintPointer(!still && time >= 0.4 && time < sentAt, time);
  };
}
