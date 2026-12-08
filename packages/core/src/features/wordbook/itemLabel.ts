/**
 * An item's Wordbook label (#590), from its cards (#598's `cardOf`, one per
 * prompt kind it was answered in outside Typing race). The only place the
 * label rules live: the web and the mobile app both read labels from here.
 */
import { WORDBOOK } from "../../config/game.ts";
import { type Card, isDue } from "../../game/fsrs/cardOf.ts";

/** The labels, in the order the Wordbook groups them. */
export const LABELS = ["due", "learning", "new", "solid"] as const;
export type Label = (typeof LABELS)[number];

/** A record with one value per label, from `f`. */
export const byLabel = <T>(f: (label: Label) => T): Record<Label, T> => ({
  due: f("due"),
  learning: f("learning"),
  new: f("new"),
  solid: f("solid"),
});

/** An item's label, with the facts its WHY line and its group's order read. */
export type ItemLabel =
  | {
      label: "due";
      /** The lowest recall chance among its cards, 0 to 1. */
      recall: number;
      /** The latest miss among its cards whose last answer was a miss; null if none was. */
      missedAt: Date | null;
    }
  | { label: "new"; answers: number }
  /** `stability`: the lowest of its cards', in days. */
  | { label: "solid"; stability: number }
  /** `due`: when its soonest card is due. */
  | { label: "learning"; due: Date };

/**
 * The label of an item with `cards` (at least one) and `answers` answers in
 * all, checked in order: DUE if any card is due, NEW under
 * `WORDBOOK.newUnder` answers, SOLID if every card's stability is
 * `WORDBOOK.solidDays` or more, else LEARNING.
 */
export function itemLabel(cards: readonly Card[], answers: number): ItemLabel {
  if (cards.length === 0) {
    throw new Error("itemLabel needs at least one card");
  }

  if (cards.some(isDue)) {
    const misses = cards
      .filter((c) => !c.lastRight)
      .flatMap((c) => (c.lastMissedAt ? [c.lastMissedAt.getTime()] : []));

    return {
      label: "due",
      recall: Math.min(...cards.map((c) => c.recall)),
      missedAt: misses.length > 0 ? new Date(Math.max(...misses)) : null,
    };
  }

  if (answers < WORDBOOK.newUnder) {
    return { label: "new", answers };
  }

  const stability = Math.min(...cards.map((c) => c.stability));

  if (stability >= WORDBOOK.solidDays) {
    return { label: "solid", stability };
  }

  return {
    label: "learning",
    due: new Date(Math.min(...cards.map((c) => c.due.getTime()))),
  };
}
