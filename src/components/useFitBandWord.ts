import { useRef } from "react";

import { FIT_STEPS_BAND_WORD, useFitText } from "@/lib/useFitText";

/**
 * Shrinks the band's word, one step at a time, until it fits on one line beside
 * its label. Returns the refs for the band, its label and its word. With
 * `cover` (Sentence building) the word is a whole sentence that wraps instead.
 */
export function useFitBandWord(cover: boolean, deps: readonly unknown[]) {
  const bandRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const wordRef = useRef<HTMLSpanElement | null>(null);

  useFitText(
    () => (wordRef.current && !cover ? [wordRef.current] : []),
    () => {
      const bandEl = bandRef.current;
      const labelEl = labelRef.current;

      if (!bandEl || !labelEl) {
        return 0;
      }

      // Measured by hand: the label keeps its size and only the word shrinks, so the
      // word's room is the band's inner width less the label and the gap, and no CSS
      // unit can subtract a sibling's rendered width.
      const cs = getComputedStyle(bandEl);
      const paddingX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const gap = parseFloat(cs.columnGap) || 0;

      return (
        bandEl.clientWidth -
        paddingX -
        labelEl.getBoundingClientRect().width -
        gap
      );
    },
    deps,
    FIT_STEPS_BAND_WORD,
  );

  return { bandRef, labelRef, wordRef };
}
