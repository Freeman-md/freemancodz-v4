import type { WalkthroughMedia } from "@/app/_components/service/Walkthrough";

const path = "https://qemzlk2cly0enwgj.public.blob.vercel-storage.com/shopping-assistant/current";

export const shoppingAssistantMedia = {
  video: `${path}/walkthrough.mp4`,
  poster: `${path}/poster.png`,
  captions: `${path}/captions.vtt`,
} satisfies WalkthroughMedia;
