"use client";

import { useState } from "react";
import type { ShoppingAssistantMedia } from "../media";

export function ShoppingAssistantPlayer({ media }: { media: ShoppingAssistantMedia }) {
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return (
      <div className="shopping-assistant-frame shopping-assistant-poster" role="status">
        <p>The video is unavailable. You can read the transcript below.</p>
      </div>
    );
  }

  return (
    <video
      className="shopping-assistant-frame"
      aria-label="Shopping assistant demo"
      src={media.video}
      poster={media.poster}
      crossOrigin="anonymous"
      controls
      playsInline
      preload="none"
      onError={() => setUnavailable(true)}
    >
      <track src={media.captions} kind="captions" label="English" srcLang="en" />
    </video>
  );
}
