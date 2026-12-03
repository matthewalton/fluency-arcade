import { useRef } from "react";

import { ComebackSparks } from "@/components/ComebackSparks";
import { wordBreakStyle } from "@/components/LangSpan";
import { Button } from "@/components/ui/Button";
import { strings } from "@/i18n/strings";
import { useFitHeight } from "@/lib/useFitText";

import type { Outcome, Round } from "../types";
import { sentenceWords } from "./sentenceBuildingRounds";

import game from "@/components/game.module.css";

import styles from "./sentence.module.css";

/** The sentence as built so far, in a box of fixed height; a word taps back out. */
export function BuiltSentence({
  round,
  placed,
  outcome,
  written,
  onTakeBack,
}: {
  round: Round;
  placed: readonly number[];
  /** Set once the round has resolved: the words take its colour. */
  outcome: Outcome | null;
  /** A right answer in another listed order, as its entry writes it: shown in place of the tiles' own capitals and punctuation. */
  written?: string;
  onTakeBack: (tile: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useFitHeight(ref, [placed.length]);
  const tiles = round.options ?? [];
  const writtenWords = written === undefined ? [] : sentenceWords(written);
  const mark = outcome
    ? outcome.reason === "correct"
      ? styles.right
      : styles.wrong
    : "";

  return (
    <div
      ref={ref}
      className={`${styles.built} ${mark} ${outcome?.comeback ? game.promptComeback : ""}`}
      role="group"
      aria-label={strings.sentence.answerRow}
      lang={round.answerLang.code}
      dir={round.answerLang.dir}
      style={wordBreakStyle(round.reveal)}
    >
      {placed.map((i, k) => (
        <Button
          key={i}
          silent
          className={styles.word}
          aria-disabled={outcome != null}
          onClick={() => onTakeBack(i)}
        >
          {writtenWords.at(k) ?? tiles[i]}
        </Button>
      ))}
      {!outcome && placed.length < tiles.length && (
        <span className={styles.cursor} aria-hidden="true" />
      )}
      {outcome?.comeback && <ComebackSparks />}
    </div>
  );
}
