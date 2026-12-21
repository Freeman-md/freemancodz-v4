import { ease, progress } from "./handoff-motion";
import { offerHeadlineCues, offerHighlightTime } from "./offer-timeline";

export function offerHeadlineRenderer(headline: HTMLElement) {
  const range = headline.ownerDocument.createRange();

  const beats = offerHeadlineCues.map(([start, end], index) => {
    const lines = [...headline.querySelectorAll<HTMLElement>(`[data-headline-beat="${index}"]`)];

    const words = lines.flatMap((line) =>
      [...line.querySelectorAll<HTMLElement>("[data-offer-word]")].map((element) => ({
        element,
        length: element.textContent?.length ?? 0,
        edges: [] as number[],
      })),
    );

    return {
      start,
      end,
      words,
      marks: lines.flatMap((line) => [...line.querySelectorAll("mark")]),
      length: words.reduce((length, word) => length + word.length, 0),
    };
  });

  function measure() {
    for (const { words } of beats) {
      for (const word of words) {
        const text = word.element.firstChild;

        if (!text) {
          continue;
        }

        const box = word.element.getBoundingClientRect();

        word.edges = Array.from({ length: word.length }, (_, index) => {
          range.setStart(text, 0);
          range.setEnd(text, index + 1);

          return (range.getBoundingClientRect().right - box.left) / box.width;
        });
      }
    }
  }

  function paint(time: number | null) {
    for (const { start, end, words, marks, length } of beats) {
      let count = time === null ? length : Math.floor(progress(time, start, end) * length);

      for (const word of words) {
        if (count >= word.length) {
          word.element.style.removeProperty("--offer-word-clip");
        } else {
          const shown = count > 0 ? word.edges[count - 1] : 0;

          word.element.style.setProperty(
            "--offer-word-clip",
            `inset(-0.2em ${(1 - shown) * 100}% -0.2em 0)`,
          );
        }

        count = Math.max(0, count - word.length);
      }

      for (const mark of marks) {
        const highlight = time === null ? 1 : ease(time, end - 0.1, end + offerHighlightTime);

        mark.style.setProperty("--offer-highlight", `${highlight * 15}%`);
      }
    }
  }

  measure();

  return { measure, paint };
}
