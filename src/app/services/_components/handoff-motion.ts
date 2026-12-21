export type HandoffBox = { left: number; top: number; width: number; height: number };

export function handoffElement(root: HTMLElement, selector: string) {
  const element = root.querySelector<HTMLElement>(selector);

  if (!element) {
    throw new Error(`Missing handoff illustration element: ${selector}`);
  }

  return element;
}

export function measureHandoff(stage: HTMLElement) {
  const stageBox = stage.getBoundingClientRect();

  return (element: HTMLElement): HandoffBox => {
    const { left, top, width, height } = element.getBoundingClientRect();

    return {
      left: left - stageBox.left - stage.clientLeft,
      top: top - stageBox.top - stage.clientTop,
      width,
      height,
    };
  };
}

export function placeHandoff(element: HTMLElement, box: HandoffBox) {
  element.style.transform = `translate(${box.left}px, ${box.top}px)`;
  element.style.width = `${box.width}px`;
  element.style.height = `${box.height}px`;
}

export function setHandoffOpacity(element: HTMLElement, opacity: number) {
  element.style.opacity = String(opacity);
}

export function progress(time: number, start: number, end: number) {
  return Math.max(0, Math.min(1, (time - start) / (end - start)));
}

export function ease(time: number, start: number, end: number) {
  const portion = progress(time, start, end);

  return portion * portion * (3 - 2 * portion);
}

export function mix(from: number, to: number, portion: number) {
  return from + (to - from) * portion;
}
