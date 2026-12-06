import type { DuelState } from "./duel.ts";

/**
 * The band's labels, read from the app's interface text: its translator
 * (next-intl's on the web, use-intl's in the mobile app) fits as it is.
 */
interface BandText {
  (key: "correct" | "comeback" | "wrong" | "tooSlow" | "timeUp"): string;
  (key: "stageUp", values: { stage: number }): string;
}

/**
 * The band over the prompt after an outcome: its colour, its pixel label, and
 * which word sits beside the label (the round's answer or one of the pack's
 * feedback words), or null for none.
 */
export type FeedbackBandContent = {
  tone: "right" | "wrong" | "stage";
  label: string;
  word: "reveal" | "correct" | "comeback" | "stageClear" | null;
};

/**
 * Which band shows for the latest outcome, or null for none (nothing shows while playing).
 * The right answer that clears a stage shows the STAGE band instead of CORRECT,
 * and a comeback (an item last missed, now right) shows the COMEBACK band.
 */
export function feedbackBandContent(
  {
    phase,
    outcome,
    round,
    stage,
  }: Pick<DuelState, "phase" | "outcome" | "round" | "stage">,
  t: BandText,
): FeedbackBandContent | null {
  if (phase !== "resolving" || !outcome) {
    return null;
  }

  // One band, not CORRECT then a second band: the stage it leads to.
  const stageBand: FeedbackBandContent = {
    tone: "stage",
    label: t("stageUp", { stage: stage + 1 }),
    word: "stageClear",
  };

  if (round.board) {
    // Matching pairs: a pair's result stays on its tiles; a band only when the board ends.
    if (outcome.reason === "timeout") {
      return { tone: "wrong", label: t("timeUp"), word: null };
    }

    return outcome.stageCleared ? stageBand : null;
  }

  if (outcome.reason !== "correct") {
    return {
      tone: "wrong",
      label: outcome.reason === "timeout" ? t("tooSlow") : t("wrong"),
      word: "reveal",
    };
  }

  if (outcome.stageCleared) {
    return stageBand;
  }

  return outcome.comeback
    ? { tone: "right", label: t("comeback"), word: "comeback" }
    : { tone: "right", label: t("correct"), word: "correct" };
}
