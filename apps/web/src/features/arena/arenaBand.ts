import type { Outcome, Phase } from "@fluency-arcade/core/game/types";

import type { Translator } from "@/i18n/translator";

import type { VersusBandView } from "../versus/versusBand";

/**
 * The band after an Arena answer: as solo's, since nobody races. A right
 * answer breaks no rival heart (ADR 0026), so it says CORRECT; a miss shows
 * the answer.
 */
export function arenaBand(
  phase: Phase,
  outcome: Outcome | null,
  t: Translator,
): VersusBandView | null {
  if (phase !== "resolving" || !outcome) {
    return null;
  }

  if (outcome.loser === "rival") {
    return { tone: "right", label: t("correct"), word: "cheer" };
  }

  return {
    tone: "wrong",
    label: outcome.reason === "timeout" ? t("tooSlow") : t("wrong"),
    word: "reveal",
  };
}
