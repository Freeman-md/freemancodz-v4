import { measureEnquiry } from "./enquiry-geometry";
import { enquiryRequestRenderer } from "./enquiry-request-motion";
import { enquiryDuration } from "./enquiry-timeline";
import { useHandoffClock } from "./use-handoff-clock";

export const enquiryAnimation = "enquiry-pass";

function createEnquiryRenderer(stage: HTMLElement) {
  const drawRequest = enquiryRequestRenderer(stage);

  let geometry: ReturnType<typeof measureEnquiry>;

  return (time: number, resized: boolean) => {
    if (resized) {
      geometry = measureEnquiry(stage);
    }

    drawRequest(time, geometry);
  };
}

export function useEnquiryPlayback(animate: boolean, playing: boolean) {
  return useHandoffClock(
    animate,
    playing,
    { name: enquiryAnimation, duration: enquiryDuration },
    createEnquiryRenderer,
  );
}
