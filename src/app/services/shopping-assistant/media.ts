import type { WalkthroughMedia } from "@/app/_components/service/Walkthrough";

import {
  SHOPPING_ASSISTANT_MEDIA_PATH as path,
  shoppingAssistantOffer,
} from "@/app/_config/offers";

export const shoppingAssistantMedia = {
  video: `${path}/walkthrough.mp4`,
  poster: shoppingAssistantOffer.poster,
  captions: `${path}/captions.vtt`,
} satisfies WalkthroughMedia;
