import { isAcceptedAnswer } from "@/lib/matching";
import type { LanguagePack } from "@/packs/types";

import type { DuelAction } from "./duel";
import type { Minigame, Round } from "./types";

/**
 * The resolve a solo answer makes: right breaks the rival's heart, wrong
 * yours. A minigame that lets the player choose the item (Matching pairs)
 * judges the pair they made, `itemId`.
 */
export function answered(
  pack: LanguagePack,
  minigame: Minigame,
  shown: Round,
  answer: string,
  itemId?: string,
): DuelAction {
  const round =
    itemId && minigame.pickRound ? minigame.pickRound(shown, itemId) : shown;
  const correct = isAcceptedAnswer(
    answer,
    round.accepted,
    pack.matching,
    round.answerLang.code,
  );

  return {
    type: "resolve",
    round,
    loser: correct ? "rival" : "you",
    reason: correct ? "correct" : "wrong",
    given: answer,
    at: performance.now(),
  };
}
