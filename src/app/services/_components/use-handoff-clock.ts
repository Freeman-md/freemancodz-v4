import { useLayoutEffect, useRef } from "react";

export function useHandoffClock(
  animate: boolean,
  playing: boolean,
  { name, duration }: { name: string; duration: number },
  createRenderer: (stage: HTMLElement) => (time: number, resized: boolean) => void,
) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = ref.current;

    if (!stage || !animate) {
      return;
    }

    // The illustrations share the carousel's CSS play state and completion event.
    const animation = stage
      .getAnimations()
      .find((item): item is CSSAnimation => (item as CSSAnimation).animationName === name);

    if (!animation) {
      return;
    }

    const render = createRenderer(stage);

    let frame = 0;

    let drawnTime = -1;

    let resized = true;

    const draw = () => {
      const time = Math.min(duration, Number(animation.currentTime ?? 0) / 1000);

      if (resized || drawnTime !== time) {
        render(time, resized);
        drawnTime = time;
        resized = false;
      }

      if (playing && time < duration) {
        frame = requestAnimationFrame(draw);
      }
    };

    const layout = new ResizeObserver(() => {
      resized = true;
      cancelAnimationFrame(frame);
      draw();
    });

    draw();
    layout.observe(stage);

    return () => {
      cancelAnimationFrame(frame);
      layout.disconnect();
    };
  }, [animate, playing, name, duration, createRenderer]);

  return ref;
}
