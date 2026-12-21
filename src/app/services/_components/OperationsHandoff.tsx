import type { CSSProperties } from "react";
import { OperationsCabinetFrames } from "./OperationsCabinetFrames";
import { OperationsCakeEnding, OperationsCakeFrames } from "./OperationsCakeFrames";
import { OperationsStudyFrames } from "./OperationsStudyFrames";
import { operationsShotRenderer } from "./operations-shot-motion";
import { operationsDuration } from "./operations-timeline";
import { useHandoffClock } from "./use-handoff-clock";

const animation = { name: "operations-pass", duration: operationsDuration };

export function OperationsHandoff({
  animate,
  playing,
  onComplete,
}: {
  animate: boolean;
  playing: boolean;
  onComplete: () => void;
}) {
  const ref = useHandoffClock(animate, playing, animation, operationsShotRenderer);

  return (
    <div
      className="operations-flow"
      data-operations-animate={animate ? "" : undefined}
      style={{ "--operations-duration": `${operationsDuration}s` } as CSSProperties}
      ref={ref}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === animation.name) {
          onComplete();
        }
      }}
    >
      <div className="bo-scene-deck">
        {animate ? (
          <>
            <OperationsStudyFrames />
            <OperationsCabinetFrames />
            <OperationsCakeFrames />
          </>
        ) : (
          <OperationsCakeEnding still />
        )}
      </div>
      <p className="bo-category">{animate ? null : "Custom cake bakery"}</p>
    </div>
  );
}
