"use client";

import { useRef } from "react";

import { LangSpan, wordBreakStyle } from "@/components/LangSpan";
import { fill, strings } from "@/i18n/strings";
import { useFitHeight } from "@/lib/useFitText";

import type { DuelState } from "../duel";
import type { Outcome } from "../types";

import styles from "./listening.module.css";

/** The panel's label and colour: the STAGE or COMEBACK band's on a right answer that is one. */
function bandOf(outcome: Outcome, stage: number) {
  if (outcome.reason === "timeout") {
    return { label: strings.tooSlow, tone: styles.wrong };
  }

  if (outcome.reason === "wrong") {
    return { label: strings.wrong, tone: styles.wrong };
  }

  if (outcome.stageCleared) {
    return {
      label: fill(strings.stageUp, { stage: stage + 1 }),
      tone: styles.stage,
    };
  }

  return {
    label: outcome.comeback ? strings.comeback : strings.correct,
    tone: styles.right,
  };
}

/**
 * Listening's outcome, in place of REPLAY and the fuse: the written word, so
 * the player links sound and spelling, and its meaning after a miss. Long
 * words and meanings step down to fit the panel.
 */
export function ListeningFeedback({
  state,
  outcome,
}: {
  state: DuelState;
  outcome: Outcome;
}) {
  const { round } = state;
  const ref = useRef<HTMLDivElement | null>(null);
  const { label, tone } = bandOf(outcome, state.stage);

  useFitHeight(ref, [state.fxKey]);

  return (
    <div ref={ref} className={`${styles.feedback} ${tone}`}>
      <span className={styles.feedbackLabel}>{label}</span>
      <span
        className={styles.written}
        lang={round.prompt.lang}
        dir={round.prompt.dir}
        style={wordBreakStyle(round.prompt)}
      >
        {round.prompt.text}
      </span>
      {outcome.reason !== "correct" && (
        <LangSpan t={round.reveal} className={styles.revealed} />
      )}
    </div>
  );
}
