import { handoffElement } from "./handoff-motion";
import { offerHeadlineRenderer } from "./offer-headline-motion";
import { createOfferFlows } from "./offer-motion";
import {
  offerFlowGap,
  offerFlowVisibility,
  offerHeadlineCues,
  offerHighlightTime,
} from "./offer-timeline";

const desktopVisibility = 0.4;

const headlineEnd = offerHeadlineCues[2][1] + offerHighlightTime;

export function startOfferPlayback(stage: HTMLElement, desktop: boolean) {
  const headline = handoffElement(stage, ".offer-headline");

  const title = offerHeadlineRenderer(headline);

  const flows = createOfferFlows(stage);

  let canvasVisible = false;

  let headlineVisible = false;

  let pageVisible = false;

  let headingTime = 0;

  let flowIndex = 0;

  let flowTime = -offerFlowGap;

  let lastFrame: number | null = null;

  let frame: number | null = null;

  function needsFrame() {
    if (!pageVisible || flowIndex === flows.length) {
      return false;
    }

    if (desktop) {
      return canvasVisible;
    }

    return headingTime < headlineEnd ? headlineVisible : flows[flowIndex].visible;
  }

  function schedule() {
    if (needsFrame()) {
      frame ??= requestAnimationFrame(advance);
    } else {
      if (frame !== null) {
        cancelAnimationFrame(frame);
      }

      frame = null;
      lastFrame = null;
    }
  }

  function advance(now: number) {
    frame = null;

    if (!needsFrame()) {
      lastFrame = null;

      return;
    }

    const delta = lastFrame === null ? 0 : Math.max(0, (now - lastFrame) / 1000);

    lastFrame = now;

    if (headingTime < headlineEnd) {
      headingTime = Math.min(headlineEnd, headingTime + delta);
      title.paint(headingTime);
    } else {
      const flow = flows[flowIndex];

      flowTime = Math.min(flow.end, flowTime + delta);
      flow.paint(flowTime);
      if (flowTime >= flow.end) {
        flowIndex += 1;
        flowTime = -offerFlowGap;
      }
    }

    schedule();
  }

  title.paint(0);
  flows.forEach((flow) => flow.paint(-1));

  const viewport = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        if (target === stage) {
          canvasVisible = intersectionRatio >= desktopVisibility;
        } else if (target === headline) {
          headlineVisible = intersectionRatio >= offerFlowVisibility;
        } else {
          const flow = flows.find(({ section }) => section === target);

          if (flow) {
            flow.visible = intersectionRatio >= offerFlowVisibility;
          }
        }
      }

      schedule();
    },
    { threshold: [desktopVisibility, offerFlowVisibility] },
  );

  const size = new ResizeObserver(() => {
    title.measure();
    title.paint(headingTime);
    // Repaint a paused packet against the resized connectors without moving its clock.
    if (headingTime >= headlineEnd) {
      flows[flowIndex]?.paint(flowTime);
    }
  });

  if (desktop) {
    viewport.observe(stage);
  } else {
    viewport.observe(headline);
    flows.forEach(({ section }) => viewport.observe(section));
  }

  size.observe(stage);
  size.observe(headline);

  return {
    setPageVisible(visible: boolean) {
      pageVisible = visible;
      schedule();
    },
    stop() {
      pageVisible = false;
      schedule();
      viewport.disconnect();
      size.disconnect();
      title.paint(null);
      flows.forEach((flow) => flow.paint(null));
    },
  };
}
