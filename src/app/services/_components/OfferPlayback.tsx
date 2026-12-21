"use client";

import { type ReactNode, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { startOfferPlayback } from "./offer-playback";
import { offerDesktopQuery } from "./offer-timeline";
import { useWorkflowVisibility } from "./use-workflow-visibility";

function watchDesktop(notify: () => void) {
  const query = window.matchMedia(offerDesktopQuery);

  query.addEventListener("change", notify);

  return () => query.removeEventListener("change", notify);
}

export function OfferPlayback({
  heading,
  study,
  shopping,
  enquiry,
  scheduling,
}: {
  heading: ReactNode;
  study: ReactNode;
  shopping: ReactNode;
  enquiry: ReactNode;
  scheduling: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);

  const playback = useRef<ReturnType<typeof startOfferPlayback> | null>(null);

  const desktop = useSyncExternalStore(
    watchDesktop,
    () => window.matchMedia(offerDesktopQuery).matches,
    () => true,
  );

  const { motion, pageVisible } = useWorkflowVisibility();

  useLayoutEffect(() => {
    if (!motion || !stage.current) {
      return;
    }

    const controller = startOfferPlayback(stage.current, desktop);

    playback.current = controller;

    return () => {
      playback.current = null;
      controller.stop();
    };
  }, [motion, desktop]);

  useLayoutEffect(() => {
    playback.current?.setPageVisible(pageVisible && motion);
  }, [motion, desktop, pageVisible]);

  return (
    <div ref={stage} className="offer-canvas">
      <div className="offer-composition">
        {heading}
        {desktop ? (
          <>
            {study}
            {shopping}
            {enquiry}
            {scheduling}
          </>
        ) : (
          <>
            {enquiry}
            {study}
          </>
        )}
      </div>
    </div>
  );
}
