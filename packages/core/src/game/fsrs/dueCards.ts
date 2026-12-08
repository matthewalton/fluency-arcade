/**
 * An account's due cards in one pack (#598), worked out from its round log
 * on read, in the order the draw works them in: the most at-risk first.
 */
import { isPromptKind } from "../../features/wordbook/wordbookFilter.ts";
import type { PromptKind, Reason } from "../types.ts";
import { type Card, cardOf, isDue } from "./cardOf.ts";

/** One answer from the round log. */
export interface AnswerRow {
  itemId: string;
  promptKind: PromptKind;
  outcome: Reason;
  at: Date;
}

/** A round with how long it took (null on a timeout), for the Progress page's SPEED (#596). */
export type TimedAnswerRow = AnswerRow & { answerMs: number | null };

/** A due card, with its recall chance now. */
export interface DueCard {
  itemId: string;
  promptKind: PromptKind;
  recall: number;
}

type Scored = DueCard & Card;

const missedAt = (c: Card) => c.lastMissedAt?.getTime() ?? -Infinity;

/** A missed card counts as lowest; then lower recall; ties by most recently missed, item id, prompt kind. */
const atRiskFirst = (a: Scored, b: Scored) =>
  Number(a.lastRight) - Number(b.lastRight) ||
  (a.lastRight ? a.recall - b.recall : 0) ||
  missedAt(b) - missedAt(a) ||
  a.itemId.localeCompare(b.itemId) ||
  a.promptKind.localeCompare(b.promptKind);

/**
 * The due cards among `rows` as of `now`, one per item and prompt kind,
 * most at risk first. Typing race answers never count.
 */
export function dueCards(rows: readonly AnswerRow[], now: Date): DueCard[] {
  const byCard = Map.groupBy(
    rows.filter((r) => r.promptKind !== "typing"),
    (r) => `${r.itemId}\u0000${r.promptKind}`,
  );

  return [...byCard.values()]
    .map((answers): Scored => {
      const { itemId, promptKind } = answers[0];
      const card = cardOf(
        answers.map((a) => ({ at: a.at, right: a.outcome === "correct" })),
        now,
      );

      return { itemId, promptKind, ...card };
    })
    .filter(isDue)
    .toSorted(atRiskFirst)
    .map(({ itemId, promptKind, recall }) => ({ itemId, promptKind, recall }));
}

/** The items of the due cards in `kinds`, in due order, each once: what a duel works in early. */
export const dueIdsOf = (
  cards: readonly DueCard[],
  kinds: readonly PromptKind[],
): string[] => [
  ...new Set(
    cards.filter((c) => kinds.includes(c.promptKind)).map((c) => c.itemId),
  ),
];

/** Whether a value read from the server is a list of due cards. */
export const isDueCards = (value: unknown): value is DueCard[] =>
  Array.isArray(value) &&
  value.every(
    (card: unknown) =>
      card !== null &&
      typeof card === "object" &&
      "itemId" in card &&
      typeof card.itemId === "string" &&
      "promptKind" in card &&
      isPromptKind(card.promptKind) &&
      "recall" in card &&
      typeof card.recall === "number",
  );
