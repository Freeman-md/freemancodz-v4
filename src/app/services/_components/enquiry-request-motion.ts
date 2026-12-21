import type { EnquiryGeometry } from "./enquiry-geometry";
import {
  ease,
  handoffElement,
  mix,
  placeHandoff,
  progress,
  setHandoffOpacity as fade,
} from "./handoff-motion";
import { enquiryFields } from "./enquiry-timeline";

export function enquiryRequestRenderer(stage: HTMLElement) {
  const find = (selector: string) => handoffElement(stage, selector);

  const form = find(".flow-form-layer");

  const fields = [...stage.querySelectorAll<HTMLElement>("[data-enquiry-field]")];

  const send = find(".flow-send");

  const cursor = find(".flow-cursor");

  const inbox = find(".flow-inbox-layer");

  const entry = find(".flow-entry");

  const unread = find(".flow-unread");

  const mail = find(".flow-mail");

  const entryTitle = find(".flow-entry h3");

  const actions = [...stage.querySelectorAll<HTMLElement>(".flow-actions li")];

  const date = find(".flow-date");

  const monday = find(".flow-monday");

  const tuesday = find(".flow-tuesday");

  const dayArrow = find(".flow-day-arrow");

  return (time: number, geometry: EnquiryGeometry) => {
    const submittedAt = 3.53;

    const submitted = ease(time, submittedAt, 4.38);

    const promoted = ease(time, 5.57, 6.38);

    fade(form, 1 - ease(time, submittedAt, 4.06));
    fields.forEach((field, index) => {
      const { value, start, end } = enquiryFields[index];

      const text = value.slice(0, Math.floor(value.length * progress(time, start, end)));

      if (field.textContent !== text) {
        field.textContent = text;
      }

      field.classList.toggle("flow-caret", time >= start - 0.12 && time < end);
      if (index === 2) {
        fade(field, Number(time < submittedAt));
      }
    });
    const pressed = time >= 3.26 && time < submittedAt;

    const flight = ease(time, 2.64, 3.25);

    const { left, top, width, height } = geometry.send;

    const x = mix(geometry.width - 16, left + width * 0.68 - 4, flight);

    const y = mix(geometry.height - 21, top + height * 0.58 - 4, flight);

    send.toggleAttribute("data-pressed", pressed);
    cursor.style.transform = `translate(${x}px, ${y}px) scale(${pressed ? 0.82 : 1})`;
    fade(cursor, ease(time, 2.64, 2.85) * (1 - ease(time, 3.58, 3.87)));

    const position = (key: keyof typeof geometry.message) =>
      mix(
        mix(geometry.message[key], geometry.inbox[key], submitted),
        geometry.request[key],
        promoted,
      );

    placeHandoff(entry, {
      left: position("left"),
      top: position("top"),
      width: position("width"),
      height: position("height"),
    });
    entry.style.setProperty("--entry-title", `${23 * promoted}px`);
    entry.style.setProperty("--entry-sender", `${19 * submitted}px`);
    entry.style.setProperty("--entry-inset", `${mix(mix(9, 26, submitted), 54, promoted)}px`);
    entry.style.setProperty("--entry-radius", `${mix(6, 12, promoted)}px`);
    entry.style.setProperty("--entry-paper", `${promoted * 100}%`);
    entry.style.setProperty("--entry-border", `${promoted * 100}%`);
    fade(entry, Number(time >= submittedAt));
    fade(unread, submitted * (1 - promoted));
    fade(mail, promoted);
    fade(entryTitle, promoted);
    fade(inbox, ease(time, 3.77, 4.25) * (1 - ease(time, 5.65, 6.17)));
    actions.forEach((action, index) => {
      const start = 7.18 + index * 0.56;

      const reveal = ease(time, start, start + 0.3);

      fade(action, reveal);
      action.style.transform = `translateY(${6 * (1 - reveal)}px)`;
    });
    const tomorrow = ease(time, 9.44, 10.16);

    fade(date, ease(time, 7.07, 7.33));
    fade(dayArrow, ease(time, 9.44, 9.88));
    fade(monday, 1 - tomorrow * 0.3);
    fade(tuesday, tomorrow);
    monday.style.transform = `translateX(${65 * (1 - tomorrow)}px)`;
    tuesday.style.transform = `translateY(${8 * (1 - tomorrow)}px)`;
  };
}
