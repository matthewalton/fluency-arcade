import { type RefObject, useRef } from "react";

import { wordBreakStyle } from "@/components/LangSpan";
import { Button } from "@/components/ui/Button";
import { useStrings } from "@/i18n/StringsProvider";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useFitHeight } from "@/lib/useFitText";

import type { Round } from "../../types";

import styles from "../sentence-building/sentence.module.css";

/**
 * The words still to place, moved between by the arrow keys. A placed word
 * leaves a dashed space of its own width, so nothing moves.
 */
export function WordBank({
  round,
  placed,
  live,
  tileRefs,
  onPlace,
}: {
  round: Round;
  placed: readonly number[];
  live: boolean;
  tileRefs: RefObject<(HTMLButtonElement | null)[]>;
  onPlace: (tile: number) => void;
}) {
  const strings = useStrings();

  const ref = useRef<HTMLDivElement>(null);

  useFitHeight(ref, [round]);
  useArrowFocus(ref);

  return (
    <div
      ref={ref}
      className={styles.bank}
      role="group"
      aria-label={strings.sentence.tileRow}
      lang={round.answerLang.code}
      dir={round.answerLang.dir}
      style={wordBreakStyle(round.answerLang)}
    >
      {round.options?.map((word, i) =>
        placed.includes(i) ? (
          <span
            key={i}
            className={`${styles.chip} ${styles.space}`}
            aria-hidden="true"
          >
            {word}
          </span>
        ) : (
          <Button
            key={i}
            ref={(el) => {
              tileRefs.current[i] = el;
            }}
            silent
            className={`${styles.chip} ${styles.tile}`}
            aria-disabled={!live}
            onClick={() => onPlace(i)}
          >
            {word}
          </Button>
        ),
      )}
    </div>
  );
}
