type PublishedOffer = {
  path: `/services/${string}`;
  name: string;
  summary: string;
  poster: string;
};

export const SHOPPING_ASSISTANT_MEDIA_PATH =
  "https://qemzlk2cly0enwgj.public.blob.vercel-storage.com/shopping-assistant/current";

export const shoppingAssistantOffer = {
  path: "/services/shopping-assistant",
  name: "Shopping Assistant",
  summary:
    "Turn product enquiries into sales with catalogue-backed answers, shopper-approved baskets, and a handoff to your checkout.",
  poster: `${SHOPPING_ASSISTANT_MEDIA_PATH}/poster.png`,
} satisfies PublishedOffer;

export const publishedOffers: readonly PublishedOffer[] = [shoppingAssistantOffer];
