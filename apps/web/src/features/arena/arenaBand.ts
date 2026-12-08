import type { VersusBandView } from "@fluency-arcade/core/features/versus/versusBand";
import type { Outcome, Phase } from "@fluency-arcade/core/game/types";

import type { Translator } from "@/i18n/translator";

import type { ArenaRoundView } from "./arena";
import type { AttackKind } from "./arenaAttacks";

/**
 * The band after an Arena answer: as solo's, since nobody races. A right
 * answer breaks no rival heart (ADR 0026), so it says CORRECT; a miss shows
 * the answer. A right answer that sent an attack says so and what it does
 * to the rival; one that cancelled an incoming attack says BLOCKED (#515).
 */
export function arenaBand(
  phase: Phase,
  outcome: Outcome | null,
  round: Pick<ArenaRoundView, "sent" | "blocked"> | null,
  rivalName: string,
  t: Translator,
): VersusBandView | null {
  if (phase !== "resolving" || !outcome) {
    return null;
  }

  if (outcome.loser === "rival") {
    const attack = (kind: AttackKind) => t(`arena.attacks.${kind}`);

    if (round?.sent) {
      return {
        tone: "right",
        label: t("arena.sent", { attack: attack(round.sent) }),
        word: null,
        line: t(`arena.sentLine.${round.sent}`, { rival: rivalName }),
      };
    }

    return round?.blocked
      ? {
          tone: "right",
          label: t("arena.blocked", { attack: attack(round.blocked) }),
          word: "cheer",
        }
      : { tone: "right", label: t("correct"), word: "cheer" };
  }

  return {
    tone: "wrong",
    label: outcome.reason === "timeout" ? t("tooSlow") : t("wrong"),
    word: "reveal",
  };
}
