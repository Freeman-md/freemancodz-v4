"use client";

import { useRef, useState, type ReactNode } from "react";

export type WalkthroughMedia = {
  video: string;
  captions: string;
  poster?: string;
};

export function Walkthrough({
  media,
  label,
  transcript,
  children,
  defaultCaptions,
}: {
  media: WalkthroughMedia | null;
  label: string;
  transcript?: ReactNode;
  children?: ReactNode;
  defaultCaptions?: boolean;
}) {
  const [revealed, setRevealed] = useState(false);

  const [unavailable, setUnavailable] = useState(false);

  const booking = useRef<HTMLDivElement>(null);

  function reveal() {
    setRevealed(true);
    booking.current?.focus({ preventScroll: true });
  }

  return (
    <div className="service-walkthrough">
      {media && !unavailable ? (
        <video
          className="service-video"
          aria-label={label}
          src={media.video}
          poster={media.poster}
          crossOrigin="anonymous"
          controls
          playsInline
          preload={media.poster ? "none" : "metadata"}
          onEnded={children ? reveal : undefined}
          onError={() => setUnavailable(true)}
        >
          <track
            kind="captions"
            src={media.captions}
            srcLang="en"
            label="English"
            default={defaultCaptions}
          />
        </video>
      ) : (
        <div className="service-video service-video-placeholder" role="status">
          {unavailable ? "The video is unavailable." : "Video coming soon"}
        </div>
      )}
      {transcript}
      {children && (
        <div className={revealed ? "service-booking" : undefined} ref={booking} tabIndex={-1}>
          {revealed && children}
        </div>
      )}
    </div>
  );
}
