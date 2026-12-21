import { MousePointer2, ShoppingBag } from "lucide-react";
import type { CSSProperties } from "react";
import { ShoppingStorefront } from "./ShoppingStorefront";
import { shoppingPointerRenderer, shoppingStoreRenderer } from "./shopping-store-motion";
import { shoppingBeats, shoppingDuration } from "./shopping-timeline";
import { useHandoffClock } from "./use-handoff-clock";

const animation = { name: "shopping-pass", duration: shoppingDuration };

function createShoppingRenderer(stage: HTMLElement) {
  const drawStore = shoppingStoreRenderer(stage);

  const drawPointer = shoppingPointerRenderer(stage);

  let active = -1;

  return (time: number) => {
    const frame = shoppingBeats.findLastIndex(({ start }) => time >= start);

    if (active !== frame) {
      stage.dataset.frame = String(frame + 1);
      active = frame;
    }

    const shot = shoppingBeats[frame];

    drawStore(shot, time, shoppingBeats[frame + 1]?.start ?? shoppingDuration);
    drawPointer(time);
  };
}

export function ShoppingHandoff({
  animate,
  playing,
  onComplete,
}: {
  animate: boolean;
  playing: boolean;
  onComplete: () => void;
}) {
  const ref = useHandoffClock(animate, playing, animation, createShoppingRenderer);

  return (
    <div
      className="shopping-flow"
      data-shopping-animate={animate ? "" : undefined}
      style={{ "--shopping-duration": `${shoppingDuration}s` } as CSSProperties}
      ref={ref}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === animation.name) {
          onComplete();
        }
      }}
    >
      {animate && <ShoppingStorefront />}
      <div className="sa-exit" hidden={animate}>
        <span className="sa-empty-bag">
          <ShoppingBag />
          <span>0</span>
        </span>
        <h3>No purchase</h3>
        <p>0 items in basket</p>
      </div>
      {animate && (
        <span className="sa-pointer" hidden>
          <MousePointer2 />
        </span>
      )}
    </div>
  );
}
