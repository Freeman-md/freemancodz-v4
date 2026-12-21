export const shoppingDuration = 22.2;
export const rainySearch = "Shoes for a rainy walk to work";
export const shopClosing = 19.55;
export const shopClosed = 20.06;

export const shoppingBeats = [
  { view: "search", start: 0 },
  { view: "results", start: 3.2 },
  { view: "city", start: 6.35 },
  { view: "recommendation", start: 9.45 },
  { view: "trail", start: 12.3 },
  { view: "decision", start: 15.4 },
  { view: "exit", start: 18.8 },
] as const;

export const shoppingPointerBeats = [
  { target: "search", appears: 2.29, click: 2.97, leaves: 3.2, from: [-65, 37] },
  { target: "city", appears: 5.52, click: 6.12, leaves: 6.35, from: [67, 27] },
  { target: "trail", appears: 11.3, click: 12.07, leaves: 12.3, from: [54, 35] },
  { target: "close", appears: 18.8, click: shopClosing, leaves: 19.78, from: [-55, 62] },
] as const;
