export const offerDesktopQuery = "(min-width: 768px)";
export const offerFlowVisibility = 0.62;
export const offerHighlightTime = 0.14;
export const offerFlowGap = 0.12;

export const offerHeadlineCues = [
  [0.1, 0.93],
  [0.97, 1.45],
  [1.49, 2.01],
] as const;

export const offerScenes = [
  {
    group: ".offer-study",
    result: 5.42,
    reveals: [
      [".offer-case", 0],
      [".offer-folder-link", 0.46],
      [".offer-folder", 1.14],
      [".offer-verify", 2.16],
      [".offer-code-link", 2.38],
      [".offer-chat-status", 3.06],
      [".offer-read", 3.68],
    ],
    transfers: [
      ["folder", 0.46, 1.22, ".offer-folder-link", "right"],
      ["code", 2.38, 3.15, ".offer-code-link", "left"],
      ["request", 3.74, 4.37, ".offer-vertical-link", "up"],
      ["status", 4.56, 5.35, ".offer-vertical-link", "down"],
    ],
    cues: [
      [
        ".offer-case",
        [
          [0.18, 0.65],
          [1.43, 2.17],
          [4.16, 4.82],
        ],
      ],
      [".offer-folder", [[0.97, 1.61]]],
      [".offer-verify", [[2.15, 2.66]]],
      [
        ".offer-chat-status",
        [
          [2.95, 4.04],
          [5.08, 5.84],
        ],
      ],
    ],
  },
  {
    group: ".offer-shopping",
    result: 2.82,
    reveals: [
      [".offer-shop-terminal:first-child", 0],
      [".offer-roundtrip .offer-link:first-child", 0.6],
      [".offer-catalogue", 1.23],
      [".offer-product", 1.69],
      [".offer-roundtrip .offer-link:last-child", 1.96],
    ],
    transfers: [
      ["question", 0.6, 1.31, ".offer-roundtrip .offer-link:first-child", "right"],
      ["product", 1.96, 2.76, ".offer-roundtrip .offer-link:last-child", "left"],
    ],
    cues: [
      [
        ".offer-shop-terminal:first-child",
        [
          [0.26, 0.86],
          [2.51, 3.13],
        ],
      ],
      [".offer-catalogue", [[1.05, 2.19]]],
    ],
  },
  {
    group: ".offer-enquiry",
    result: 2.94,
    reveals: [
      [".offer-relay-step:first-child", 0],
      [".offer-enquiry-relay .offer-link:nth-child(2)", 0.55],
      [".offer-relay-step:nth-child(3)", 1.22],
      [".offer-enquiry-relay .offer-link:nth-child(4)", 2.03],
      [".offer-relay-step:last-child", 2.79],
    ],
    transfers: [
      ["enquiry", 0.55, 1.3, ".offer-enquiry-relay .offer-link:nth-child(2)", "right"],
      ["row", 2.03, 2.87, ".offer-enquiry-relay .offer-link:nth-child(4)", "right"],
    ],
    cues: [
      [".offer-envelope", [[0.19, 0.81]]],
      [".offer-spreadsheet", [[1.07, 2.28]]],
      [".offer-team-message", [[2.62, 3.28]]],
    ],
  },
  {
    group: ".offer-scheduling",
    result: 2.88,
    reveals: [
      [".offer-booking-slip", 0],
      [".offer-scheduling-map .offer-link", 0.54],
      [".offer-calendar", 1.21],
      [".offer-slot-booked", 1.54],
    ],
    transfers: [
      ["slot", 0.54, 1.29, ".offer-scheduling-map .offer-link", "right"],
      ["invite", 2.02, 2.79, ".offer-slot-booked", "confirmation"],
    ],
    cues: [
      [".offer-booking-slip", [[0.23, 0.86]]],
      [".offer-calendar", [[1.02, 2.42]]],
    ],
  },
] as const;
