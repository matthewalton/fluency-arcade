"use client";

import { useRef } from "react";

import {
  LangSpan,
  wordBreakStyle,
  WordWithReading,
} from "@/components/LangSpan";
import type { Strings } from "@/i18n/en";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import { useFitHeight } from "@/lib/useFitText";

import type { VersusBandView } from "../../../features/versus/versusBand";
import type { DuelState } from "../../duel";
import type { Outcome } from "../../types";

import styles from "./listening.module.css";

/** The panel's label and colour: the STAGE or COMEBACK band's on a right answer that is one. */
function bandOf(outcome: Outcome, stage: number, strings: Strings) {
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

/** The panel's colour for each versus band. */
const VERSUS_TONES: Record<VersusBandView["tone"], string> = {
  right: styles.right,
  wrong: styles.wrong,
  none: styles.stage,
  out: styles.out,
};

/** Versus: the band alone in the panel, in place of REPLAY while this player is out of the round. */
export function ListeningBandPanel({ band }: { band: VersusBandView }) {
  return (
    <div
      role="status"
      className={`${styles.feedback} ${VERSUS_TONES[band.tone]}`}
    >
      <span className={styles.feedbackLabel}>{band.label}</span>
    </div>
  );
}

/**
 * Listening's outcome, in place of REPLAY and the fuse: the written word, so
 * the player links sound and spelling, and its meaning after a miss (any
 * round this player didn't win). Versus labels it with its own `band`. Long
 * words and meanings step down to fit the panel.
 */
export function ListeningFeedback({
  state,
  outcome,
  band,
}: {
  state: DuelState;
  outcome: Outcome;
  band?: VersusBandView | null;
}) {
  const strings = useStrings();

  const { round } = state;
  const ref = useRef<HTMLDivElement | null>(null);
  const { label, tone } = band
    ? { label: band.label, tone: VERSUS_TONES[band.tone] }
    : bandOf(outcome, state.stage, strings);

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
        <WordWithReading
          text={round.prompt.text}
          reading={round.prompt.reading}
        />
      </span>
      {outcome.loser !== "rival" && (
        <LangSpan t={round.reveal} className={styles.revealed} />
      )}
    </div>
  );
}
