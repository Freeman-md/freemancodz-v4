import type { WalkthroughMedia } from "@/app/_components/service/Walkthrough";

// Set the verified public store's HTTPS origin when the matching assets are ready.
const publicMediaOrigin: string | null = null;

export function getShoppingAssistantMedia(
  origin: string | null = publicMediaOrigin,
): WalkthroughMedia | null {
  if (!origin) {
    return null;
  }

  const path = `${origin}/shopping-assistant/current`;

  return {
    video: `${path}/walkthrough.mp4`,
    poster: `${path}/poster.png`,
    captions: `${path}/captions.vtt`,
  };
}
