/**
 * A card (#598): one item in one prompt kind, worked out by replaying the
 * account's answers to it through FSRS (`ts-fsrs`, its default parameters).
 * The only place that calls `ts-fsrs`; the draw order, the Wordbook's labels
 * and the due forecast all build on `cardOf`.
 */
import { type Card as FsrsCard, createEmptyCard, fsrs, Rating } from "ts-fsrs";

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

/** The card just after one answer, with what `Card` reads from the answers up to it. */
type Step = {
  at: number;
  card: FsrsCard;
  right: boolean;
  lastMissedAt: Date | null;
};

/**
 * Each answer as a review at its own time, oldest first, same-day ones
 * included; right is Good and a miss is Again. One step per answer.
 */
function replay(answers: readonly CardAnswer[]): Step[] {
  const sorted = answers.toSorted((a, b) => a.at.getTime() - b.at.getTime());
  const first = sorted.at(0);

  if (!first) {
    return [];
  }

  let card = createEmptyCard(first.at);
  let lastMissedAt: Date | null = null;

  return sorted.map((answer) => {
    card = scheduler.next(
      card,
      answer.at,
      answer.right ? Rating.Good : Rating.Again,
    ).card;
    lastMissedAt = answer.right ? lastMissedAt : answer.at;

    return {
      at: answer.at.getTime(),
      card,
      right: answer.right,
      lastMissedAt,
    };
  });
}

const cardAfter = (step: Step, now: Date): Card => ({
  recall: scheduler.get_retrievability(step.card, now, false),
  stability: step.card.stability,
  due: step.card.due,
  lastRight: step.right,
  lastMissedAt: step.lastMissedAt,
});

/** The card after `answers` (at least one), as of `now`. */
export function cardOf(answers: readonly CardAnswer[], now: Date): Card {
  const last = replay(answers).at(-1);

  if (!last) {
    throw new Error("cardOf needs at least one answer");
  }

  return cardAfter(last, now);
}

/**
 * The card at any moment, from the answers up to it (null before the
 * first): `answers` go through FSRS once, so the Progress page (#596) reads
 * a card at every point of a chart without replaying them each time.
 */
export function cardTimeline(
  answers: readonly CardAnswer[],
): (now: Date) => Card | null {
  const steps = replay(answers);

  return (now) => {
    const step = steps.findLast((s) => s.at <= now.getTime());

    return step ? cardAfter(step, now) : null;
  };
}

/** Due: its recall chance is under `DESIRED_RECALL`, or its last answer was a miss. */
export const isDue = (card: Card): boolean =>
  !card.lastRight || card.recall < DESIRED_RECALL;
