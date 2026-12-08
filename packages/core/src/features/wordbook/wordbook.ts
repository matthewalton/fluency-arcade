import type { PromptKind } from "../../game/types.ts";
import type { FocusPick } from "./focusItems.ts";
import type { Label } from "./itemLabel.ts";
import type { ProgressWeek } from "./progressWeeks.ts";
import type { WeakSpot } from "./weakSpot.ts";
import type { Where } from "./whereLines.ts";
import type { GameFilter } from "./wordbookFilter.ts";
import type { LabelledItem } from "./wordbookLabels.ts";
import type { ItemHistory } from "./wordHistory.ts";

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
  /** HISTORY for each Game filter, so changing the filter needs no new read. */
  history: Record<GameFilter, ItemHistory>;
  /** WHERE, across every game whatever the Game filter. */
  where: Where;
};

/** One item in the Wordbook's list: its item stats, with its label and when it was last answered. */
export type GroupedEntry = WordbookEntry & LabelledItem;

/** How many rows each label's group shows. */
export type Shown = Record<Label, number>;

/** The signed-in account's Wordbook in one pack: every item it has answered, grouped by label. */
export type WordbookGroups = {
  /** Every item in each label's group. */
  counts: Record<Label, number>;
  /** Each group's first rows in its order, as many as it shows; with `whole`, every one. */
  groups: Record<Label, GroupedEntry[]>;
  /** Whether `groups` holds every item (sent while the search or a filter is on, which the browser applies). */
  whole: boolean;
  /** When the labels were worked out, which their WHY lines count from. */
  at: Date;
};

/** A focus item and its label, for its meter. */
type FocusItem = {
  itemId: string;
  label: Extract<Label, "due" | "learning">;
};

/** What FOCUS TODAY and PROGRESS show over the Wordbook's list, besides the label counts the list has. */
export type WordbookBoards = {
  /** PROGRESS's weeks, oldest first; one in the account's first week. */
  weeks: ProgressWeek[];
  /** Null when no prompt kind stands out this week. */
  weak: WeakSpot | null;
  /** Null with nothing DUE or LEARNING. */
  focus: (Omit<FocusPick, "itemIds"> & { items: FocusItem[] }) | null;
};

/** The mobile app's Wordbook in one pack: every item, grouped by label (`whole`), with FOCUS TODAY and PROGRESS. */
export type AppWordbook = { book: WordbookGroups; boards: WordbookBoards };
