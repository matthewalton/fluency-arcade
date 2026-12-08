import { WORDBOOK } from "../../config/game.ts";
import type { Direction, PromptKind, Reason } from "../../game/types.ts";

/** One round from an item's round log, with the game and direction of its duel. */
export type LoggedRound = {
  at: Date;
  /** The duel's minigame id: a minigame's, or `wordbies` or `arena` for those modes' duels. */
  minigame: string;
  /** The duel's direction; null for minigames without one. */
  direction: Direction | null;
  kind: PromptKind;
  outcome: Reason;
  /** Null for a round that wasn't timed (too slow, or before times were kept). */
  answerMs: number | null;
  given: string | null;
};

/** One answer on an opened row's dot charts. */
export type HistorySquare = Pick<
  LoggedRound,
  "at" | "minigame" | "direction" | "outcome" | "answerMs"
>;

/** The item's latest `WORDBOOK.historyAnswers` answers, oldest first. */
export function historyStrip(
  roundsNewestFirst: readonly LoggedRound[],
): HistorySquare[] {
  return roundsNewestFirst
    .slice(0, WORDBOOK.historyAnswers)
    .map(({ at, minigame, direction, outcome, answerMs }) => ({
      at,
      minigame,
      direction,
      outcome,
      answerMs,
    }))
    .reverse();
}
