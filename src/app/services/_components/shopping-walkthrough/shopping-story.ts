export const shopperQuestion = "Will either pair keep my feet dry?";
export const shopperReply = "Trail Trainer has a waterproof membrane. What size do you wear?";

type Draft = { message: string; start: number; stop: number; send: number };
type Click = { key: string; entry: number; press: number };
type Transfer = { key: string; label: string; start: number; end: number; photo?: boolean };

export type ShoppingStep = {
  label: string;
  end: number;
  draft?: Draft;
  clicks?: readonly Click[];
  transfer?: Transfer;
};

export const shoppingSteps: readonly ShoppingStep[] = [
  {
    label: "Ask in store chat",
    end: 5.6,
    draft: { message: shopperQuestion, start: 0.36, stop: 2.32, send: 3.2 },
    clicks: [{ key: "ask", entry: 2.48, press: 3 }],
  },
  {
    label: "Check product details",
    end: 11.4,
    transfer: { key: "criteria", label: "Waterproofing", start: 0.6, end: 1.6 },
  },
  {
    label: "Recommend the match",
    end: 18,
    transfer: { key: "product", label: "Trail Trainer", start: 0.68, end: 1.92, photo: true },
  },
  {
    label: "Check the shopper’s size",
    end: 25.1,
    draft: { message: "UK 8", start: 0.44, stop: 1.1, send: 2.04 },
    clicks: [{ key: "size", entry: 1.35, press: 1.85 }],
    transfer: { key: "size", label: "UK 8", start: 2.3, end: 3.39 },
  },
  {
    label: "Add to basket",
    end: 32,
    clicks: [
      { key: "basket", entry: 1.35, press: 2.27 },
      { key: "checkout", entry: 5.58, press: 6.55 },
    ],
    transfer: { key: "basket", label: "Trail Trainer · UK 8", start: 2.49, end: 3.6, photo: true },
  },
  {
    label: "Complete checkout",
    end: 40,
    clicks: [{ key: "pay", entry: 1.32, press: 2.18 }],
  },
];
