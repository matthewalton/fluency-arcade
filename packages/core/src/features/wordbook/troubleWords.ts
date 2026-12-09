/**
 * FOCUS TODAY's trouble words (#661): the items an account keeps missing,
 * over all time and every game and tier. Worked out from the round log on
 * read.
 */
import { WORDBOOK } from "../../config/game.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";

/** A trouble word: its right and all answers, and the misses in a row ending at its latest answer. */
export type TroubleWord = {
  itemId: string;
  right: number;
  total: number;
  missedLast: number;
};

/** A trouble word with what its order reads: its share right and its latest miss. */
type Ranked = TroubleWord & { share: number; lastMiss: number };

/** One item's answers, as its trouble word reads them. */
function tally(itemId: string, answers: readonly AnswerRow[]): Ranked {
  const inOrder = answers.toSorted((a, b) => a.at.getTime() - b.at.getTime());
  const right = inOrder.filter((a) => a.outcome === "correct").length;
  const lastRight = inOrder.findLastIndex((a) => a.outcome === "correct");
  const misses = inOrder.filter((a) => a.outcome !== "correct");

  return {
    itemId,
    right,
    total: inOrder.length,
    missedLast: inOrder.length - 1 - lastRight,
    share: right / inOrder.length,
    lastMiss: misses.at(-1)?.at.getTime() ?? -Infinity,
  };
}

/**
 * Up to `WORDBOOK.troubleWords` items among `rows` answered
 * `WORDBOOK.troubleAnswers` times or more (Typing race aside) with
 * `WORDBOOK.troubleRight` of them or fewer right: the worst share right
 * first, then the latest miss, then item id.
 */
export function troubleWords(rows: readonly AnswerRow[]): TroubleWord[] {
  const byItem = Map.groupBy(
    rows.filter((r) => r.promptKind !== "typing"),
    (r) => r.itemId,
  );

  return [...byItem]
    .map(([itemId, answers]) => tally(itemId, answers))
    .filter(
      (t) =>
        t.total >= WORDBOOK.troubleAnswers && t.share <= WORDBOOK.troubleRight,
    )
    .toSorted(
      (a, b) =>
        a.share - b.share ||
        b.lastMiss - a.lastMiss ||
        a.itemId.localeCompare(b.itemId),
    )
    .slice(0, WORDBOOK.troubleWords)
    .map(({ itemId, right, total, missedLast }) => ({
      itemId,
      right,
      total,
      missedLast,
    }));
}
