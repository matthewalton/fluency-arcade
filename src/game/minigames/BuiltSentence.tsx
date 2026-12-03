import { useRef } from "react";

import { ComebackSparks } from "@/components/ComebackSparks";
import { wordBreakStyle } from "@/components/LangSpan";
import { Button } from "@/components/ui/Button";
import { strings } from "@/i18n/strings";
import { useFitHeight } from "@/lib/useFitText";

import type { Outcome, Round } from "../types";
import { capitalised, edgePunctuation } from "./sentenceBuildingRounds";

import game from "@/components/game.module.css";

import styles from "./sentence.module.css";

/**
 * The sentence as built so far, in a box of fixed height; a word taps back
 * out. The sentence's opening and final punctuation sit fixed around the
 * words (the final one greyed until every word is placed), and the word
 * placed first shows a capital, as `builtSentence` checks it.
 */
export function BuiltSentence({
  round,
  placed,
  outcome,
  onTakeBack,
}: {
  round: Round;
  placed: readonly number[];
  /** Set once the round has resolved: the words take its colour. */
  outcome: Outcome | null;
  onTakeBack: (tile: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useFitHeight(ref, [placed.length]);
  const tiles = round.options ?? [];
  const { start, end } = edgePunctuation(round.reveal.text);
  const complete = placed.length === tiles.length;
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
      {start && (
        <span className={`${styles.edge} ${styles.opening}`}>{start}</span>
      )}
      {placed.map((i, k) => (
        <Button
          key={i}
          silent
          className={styles.word}
          aria-disabled={outcome != null}
          onClick={() => onTakeBack(i)}
        >
          {k === 0 ? capitalised(tiles[i]) : tiles[i]}
        </Button>
      ))}
      {!outcome && !complete && (
        <span className={styles.cursor} aria-hidden="true" />
      )}
      {end && (
        <span
          className={`${styles.edge} ${styles.final} ${complete ? "" : styles.edgeWaiting}`}
        >
          {end}
        </span>
      )}
      {outcome?.comeback && <ComebackSparks />}
    </div>
  );
}
