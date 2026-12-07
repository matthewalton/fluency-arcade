import type { PromptKind } from "../../game/types.ts";
import type { WordbookOrder, WordbookTab } from "./wordbookFilter.ts";

/** One item's totals for one prompt kind, and its run there. */
export type WordbookKind = {
  kind: PromptKind;
  right: number;
  wrong: number;
  timeouts: number;
  /** Misses in a row ending at the latest answer; a right answer resets it to 0. */
  run: number;
};

/** One item in the wordbook, from its item stats across prompt kinds. */
export type WordbookEntry = {
  itemId: string;
  /** In `PROMPT_KINDS` order; only kinds the item was asked in. */
  kinds: WordbookKind[];
  right: number;
  /** Wrong answers plus timeouts. */
  misses: number;
  timeouts: number;
  firstSeenAt: Date;
  lastMissedAt: Date | null;
  /** Mean time to answer across the item's rounds, timeouts left out; null if never answered. */
  averageMs: number | null;
};

/** One page of one Wordbook tab, with the counts the whole Wordbook shows. */
export type Wordbook = {
  /** Items the account has been asked at all. */
  seen: number;
  /** Every item missed at least once. */
  missedCount: number;
  /** Every item answered at least `WORDBOOK.bestMinAnswers` times. */
  bestCount: number;
  /** The page returned: the one asked for, or the last page if that was past the end. */
  page: number;
  pageCount: number;
  /** Up to `WORDBOOK.pageSize` items, in the tab's order; empty when `list` is sent instead. */
  entries: WordbookEntry[];
  /**
   * The tab's whole list, in its order, when it was asked for (while the
   * search or a filter is on, which the browser applies, by its own clock);
   * null when only a page was.
   */
  list: WordbookEntry[] | null;
};

/** One distinct wrong answer to an item: what was given, in which prompt kind, and how often. */
export type WrongAnswer = { given: string; kind: PromptKind; count: number };

/** What the round log adds when a wordbook row opens. */
export type WordbookDetail = {
  /** Right answers in a row, newest first, across prompt kinds. */
  rightInARow: number;
  /** Mean time to answer over every round, timeouts left out; null if never answered. */
  averageMs: number | null;
  /** Distinct wrong answers, most often given first. */
  wrongAnswers: WrongAnswer[];
};

/** Which page of a Wordbook tab to load, in which order. */
export type WordbookQuery = {
  tab: WordbookTab;
  order: WordbookOrder;
  page: number;
};
