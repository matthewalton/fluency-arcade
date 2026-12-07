/**
 * Stik's weekly summary on the Wordbook: what the account's week says (the
 * item missed most, the most improved one and the streak) and the sentence
 * Stik speaks from it. Pure, so the server and the tests share it.
 */

import type { CoachPart } from "@fluency-arcade/core/features/coach/coachParts";
import { dayBefore } from "@fluency-arcade/core/features/daily/daily";
import type { LangText } from "@fluency-arcade/core/game/types";

import type { Translator } from "@/i18n/translator";

/** One item's rounds over the last two weeks, from the round log. */
export type WeekItem = {
  itemId: string;
  /** Misses (wrong or too slow) in the last 7 days. */
  missed: number;
  /** Misses in the 7 days before those. */
  missedBefore: number;
  /** When it was last missed this week (ms since the epoch); null if not this week. */
  lastMissedAt: number | null;
  /** When it was last answered right this week (ms since the epoch); null if not this week. */
  lastRightAt: number | null;
};

/** An account's stats in one language pack, as the weekly summary reads them. */
export type WeekStats = {
  /** Whether the account has played a round in this pack. */
  played: boolean;
  /** Every item answered in the last two weeks. */
  items: WeekItem[];
  streak: { lastDay: string; current: number } | null;
};

/** What Stik's weekly summary says; null parts are left out of the sentence. */
export type WeekTip =
  | { kind: "welcome" }
  | {
      kind: "week";
      playedThisWeek: boolean;
      /** The item missed most this week. */
      missed: string | null;
      /** The item with the biggest drop in misses from the week before. */
      improved: string | null;
      /** The streak's days, while it is still alive. */
      streak: number | null;
    };

/** Compares two rankings key by key, the bigger first. */
function byKeys(a: number[], b: number[]) {
  for (const [n, key] of a.entries()) {
    const diff = (b[n] ?? 0) - key;

    if (diff !== 0) {
      return diff;
    }
  }

  return 0;
}

/** The item `rank` puts first, its keys compared biggest first; the item id settles a full tie. */
function top(items: WeekItem[], rank: (i: WeekItem) => number[]) {
  const sorted = items.toSorted(
    (a, b) => byKeys(rank(a), rank(b)) || (a.itemId < b.itemId ? -1 : 1),
  );

  return sorted.at(0)?.itemId ?? null;
}

/**
 * The week's summary from the account's stats in one pack. The most missed
 * item breaks a tie by the latest miss; the most improved is answered right
 * this week with fewer misses than the week before, never the most missed,
 * and breaks a tie by the more recent right answer.
 */
export function weekTip(stats: WeekStats, today: string): WeekTip {
  if (!stats.played) {
    return { kind: "welcome" };
  }

  const missed = top(
    stats.items.filter((i) => i.missed > 0),
    (i) => [i.missed, i.lastMissedAt ?? 0],
  );
  const improved = top(
    stats.items.filter(
      (i) =>
        i.itemId !== missed &&
        i.lastRightAt !== null &&
        i.missed < i.missedBefore,
    ),
    (i) => [i.missedBefore - i.missed, i.lastRightAt ?? 0],
  );
  const { streak } = stats;
  // Done today or yesterday: the streak ends at midnight UTC after a missed day.
  const alive =
    streak && (streak.lastDay === today || streak.lastDay === dayBefore(today));

  return {
    kind: "week",
    playedThisWeek: stats.items.some(
      (i) => i.missed > 0 || i.lastRightAt !== null,
    ),
    missed,
    improved,
    streak: alive ? streak.current : null,
  };
}

/** The `{missed}` and `{improved}` arguments when formatting a summary: each formats as its own slot, which `withWords` fills. */
const WORD_SLOTS = { missed: "{missed}", improved: "{improved}" };

/** `copy` with its `{missed}` and `{improved}` replaced by the pack words. */
function withWords(
  copy: string,
  words: { missed?: CoachPart; improved?: CoachPart },
): CoachPart[] {
  return copy
    .split(/(\{missed\}|\{improved\})/)
    .map((piece) =>
      piece === "{missed}" || piece === "{improved}"
        ? (words[piece === "{missed}" ? "missed" : "improved"] ?? piece)
        : piece,
    )
    .filter((piece) => piece !== "");
}

/** The first sentence: the week's words, or praise for a week without misses. */
function wordsSentence(
  tip: Extract<WeekTip, { kind: "week" }>,
  missed: CoachPart | null,
  improved: CoachPart | null,
  t: Translator,
): CoachPart[] {
  if (missed && improved) {
    return withWords(t("coach.weekBoth", WORD_SLOTS), { missed, improved });
  }

  if (missed) {
    return withWords(t("coach.weekMissed", WORD_SLOTS), { missed });
  }

  // A most missed item the pack can't name: the week still had misses.
  if (tip.missed) {
    return improved
      ? withWords(t("coach.weekImproved", WORD_SLOTS), { improved })
      : [];
  }

  if (improved) {
    return withWords(t("coach.weekCleanImproved", WORD_SLOTS), { improved });
  }

  return [tip.playedThisWeek ? t("coach.weekClean") : t("coach.weekQuiet")];
}

/**
 * What Stik says for the weekly summary: at most two short sentences, the
 * parts with no data left out. `word` names an item in the pack (null if it
 * can't be found).
 */
export function weekLine(
  tip: WeekTip,
  word: (itemId: string) => LangText | null,
  t: Translator,
): CoachPart[] {
  if (tip.kind === "welcome") {
    return [t("coach.welcome")];
  }

  const improved = tip.improved === null ? null : word(tip.improved);
  const first = wordsSentence(
    tip,
    tip.missed === null ? null : word(tip.missed),
    improved && { ...improved, good: true },
    t,
  );
  const streak =
    tip.streak === null
      ? null
      : tip.streak === 1
        ? t("coach.weekStreakOne")
        : t("coach.weekStreak", { n: tip.streak });

  if (!streak) {
    return first.length > 0 ? first : [t("coach.nudge")];
  }

  return first.length > 0 ? [...first, " ", streak] : [streak];
}
