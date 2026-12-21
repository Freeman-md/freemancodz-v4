import { ease, handoffElement, setHandoffOpacity as fade } from "./handoff-motion";
import { operationsShots } from "./operations-timeline";

export function operationsShotRenderer(stage: HTMLElement) {
  const category = handoffElement(stage, ".bo-category");

  const shots = [...stage.querySelectorAll<HTMLElement>(".bo-frame")].map((scene, index) => ({
    ...operationsShots[index],
    scene,
    panels: [...scene.querySelectorAll<HTMLElement>(".bo-window")],
    cue: scene.querySelector<HTMLElement>(".bo-note .bo-file, .bo-cut-point, .bo-fit .bo-stock"),
    items: [...scene.querySelectorAll<HTMLElement>(".bo-collision .bo-row")],
  }));

  let active = stage.querySelector(".bo-frame[data-active]");

  return (time: number) => {
    const final = shots[shots.length - 1];

    const shot = shots.find(({ end }) => time < end) ?? final;

    if (shot.scene !== active) {
      active?.removeAttribute("data-active");
      shot.scene.setAttribute("data-active", "");
      active = shot.scene;
    }

    const local = time - shot.start;

    const lead = shot.first ? 0.6 : 0.03;

    const lowerThird =
      (shot.first ? ease(local, 0, 0.38) : 1) *
      (shot.last && shot !== final ? 1 - ease(time, shot.end - 0.23, shot.end) : 1);

    if (category.textContent !== shot.label) {
      category.textContent = shot.label;
    }

    fade(category, lowerThird);
    category.style.transform = `translateY(${5 * (1 - lowerThird)}px)`;
    fade(
      shot.scene,
      ease(local, lead, lead + 0.28) *
        (shot === final ? 1 : 1 - ease(time, shot.end - 0.18, shot.end)),
    );
    shot.panels.forEach((panel, index) => {
      const delay = lead + index * 0.27;

      const reveal = ease(local, delay, delay + 0.3);

      fade(panel, reveal);
      panel.style.transform = `translateY(${10 * (1 - reveal)}px)`;
    });

    if (shot.cue) {
      const cue = ease(local, lead + 0.33, lead + 0.75);

      const isPanel = shot.cue.classList.contains("bo-stock");

      fade(shot.cue, isPanel ? 1 : cue);
      shot.cue.style.transform = `translateY(${(isPanel ? 16 : 5) * (1 - cue)}px)`;
    }

    shot.items.forEach((row, index) => {
      const delay = 0.4 + index * 0.42;

      fade(row, ease(local, delay, delay + 0.26));
    });
  };
}
