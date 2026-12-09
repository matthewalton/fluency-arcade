import type { PromptKind } from "../../game/types.ts";
import type { DueItem } from "./dueToday.ts";
import type { FocusPick } from "./focusItems.ts";
import type { GameRow } from "./gameRows.ts";
import type { Label } from "./itemLabel.ts";
import type { ProgressWeek } from "./progressWeeks.ts";
import type { TroubleWord } from "./troubleWords.ts";
import type { WeakSpot } from "./weakSpot.ts";
import type { LabelledItem } from "./wordbookLabels.ts";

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

/** What the round log adds when a wordbook row opens. */
export type WordbookDetail = {
  /** Right answers in a row, newest first, across prompt kinds: the STREAK. */
  rightInARow: number;
  /** The chance it is answered right now, 0 to 1 (`itemRecall`); null for an item only typed in Typing race. */
  recall: number | null;
  /** Right answers and all answers, all time. */
  right: number;
  total: number;
  firstSeenAt: Date;
  /** BY GAME: one row per game and direction, most answers first. */
  games: GameRow[];
};

/** One item in the Wordbook's list: its item stats, with its label and when it was last answered. */
export type GroupedEntry = WordbookEntry & LabelledItem;

/** How many rows each label's group shows. */
export type Shown = Record<Label, number>;

/** The signed-in account's Wordbook in one pack: every item it has answered, grouped by label. */
export type WordbookGroups = {
  /** Every item in each label's group. */
  counts: Record<Label, number>;
  /** Every item not DUE now that comes due by this time tomorrow (`dueForecast`). */
  tomorrow: number;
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

/** FOCUS TODAY (#661): the DUE items PRACTISE picks from, the answer time ABOUT N MIN reads, and the trouble words. */
export type FocusToday = {
  /** Every DUE item, lowest recall chance first; the browser keeps the ones its search and filters match. */
  due: DueItem[];
  /** The account's average answer time (`answerTimeMs`). */
  answerMs: number;
  /** All time, every game and tier: they ignore the search and filters. */
  trouble: TroubleWord[];
};

/** What FOCUS TODAY and PROGRESS show over the Wordbook's list, besides the label counts the list has. */
export type WordbookBoards = {
  /** PROGRESS's weeks, oldest first; one in the account's first week. */
  weeks: ProgressWeek[];
  /** Null for a new account, with nothing answered outside Typing race. */
  today: FocusToday | null;
};

/** The mobile app's FOCUS TODAY and PROGRESS: its focus items and weak spot, until it has due today and trouble words (#691). */
export type AppBoards = {
  weeks: ProgressWeek[];
  /** Null when no prompt kind stands out this week. */
  weak: WeakSpot | null;
  /** Null with nothing DUE or LEARNING. */
  focus: (Omit<FocusPick, "itemIds"> & { items: FocusItem[] }) | null;
};

export type AppWordbook = { book: WordbookGroups; boards: AppBoards };
