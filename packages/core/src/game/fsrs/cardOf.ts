/**
 * A card (#598): one item in one prompt kind, worked out by replaying the
 * account's answers to it through FSRS (`ts-fsrs`, its default parameters).
 * The only place that calls `ts-fsrs`; the draw order, the Wordbook's labels
 * and the due forecast all build on `cardOf`.
 */
import { createEmptyCard, fsrs, Rating } from "ts-fsrs";

/** The recall chance FSRS schedules for: a card below it is due. */
const DESIRED_RECALL = 0.9;

/** One answer from the round log: right, or a miss (wrong or too slow). */
export interface CardAnswer {
  at: Date;
  right: boolean;
}

/** Where a card stands now. */
export interface Card {
  /** How likely the player is to remember it now, 0 to 1. */
  recall: number;
  /** How many days the memory lasts. */
  stability: number;
  /** When FSRS next schedules it. */
  due: Date;
  /** Whether the last answer was right. */
  lastRight: boolean;
  /** The last miss; null if it was never missed. */
  lastMissedAt: Date | null;
}

const scheduler = fsrs({ request_retention: DESIRED_RECALL });

/**
 * The card after `answers` (at least one), as of `now`: each answer is a
 * review at its own time, oldest first, same-day ones included; right is
 * Good and a miss is Again.
 */
export function cardOf(answers: readonly CardAnswer[], now: Date): Card {
  const sorted = answers.toSorted((a, b) => a.at.getTime() - b.at.getTime());
  const first = sorted.at(0);
  const last = sorted.at(-1);

  if (!first || !last) {
    throw new Error("cardOf needs at least one answer");
  }

  let card = createEmptyCard(first.at);

  for (const answer of sorted) {
    card = scheduler.next(
      card,
      answer.at,
      answer.right ? Rating.Good : Rating.Again,
    ).card;
  }

  const lastMissedAt = sorted.findLast((a) => !a.right)?.at ?? null;

  return {
    recall: scheduler.get_retrievability(card, now, false),
    stability: card.stability,
    due: card.due,
    lastRight: last.right,
    lastMissedAt,
  };
}

/** Due: its recall chance is under `DESIRED_RECALL`, or its last answer was a miss. */
export const isDue = (card: Card): boolean =>
  !card.lastRight || card.recall < DESIRED_RECALL;
