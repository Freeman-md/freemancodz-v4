const stories = [
  { label: "Study-abroad agency", lengths: [2.8, 2, 2.25, 2.55, 2.45, 2.4] },
  { label: "Cabinet-making workshop", lengths: [2.75, 2.5, 2.1, 2.05, 2.55, 2.4] },
  { label: "Custom cake bakery", lengths: [2.75, 2.2, 2.2, 2.55, 2.65, 2.55] },
] as const;

let nextStart = 0;

export const operationsShots = stories.flatMap(({ label, lengths }) =>
  lengths.map((length, index) => {
    const start = nextStart;

    nextStart += length;

    return { label, start, end: nextStart, first: index === 0, last: index === lengths.length - 1 };
  }),
);

export const operationsDuration = nextStart;
