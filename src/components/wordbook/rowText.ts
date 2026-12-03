import { fill, strings } from "@/i18n/strings";
import { daysSince } from "@/lib/dates";
import type { WordbookOrder, WordbookTab } from "@/lib/wordbookFilter";
import type { WordbookEntry } from "@/server/data/wordbookTotals";

const s = strings.wordbook;

/** A day as TODAY, YESTERDAY or "n days ago"; a dash when there is none. */
function whenText(d: Date | null): string {
  if (!d) {
    return s.none;
  }

  const n = daysSince(d);

  return n === 0
    ? strings.dates.today
    : n === 1
      ? strings.dates.yesterday
      : fill(strings.dates.daysAgo, { n });
}

export const secondsText = (ms: number | null) =>
  ms == null ? s.none : fill(s.seconds, { n: (ms / 1000).toFixed(1) });

const missesText = (n: number) => (n === 1 ? s.oneMiss : fill(s.misses, { n }));

export const percent = (right: number, total: number) =>
  Math.round((100 * right) / Math.max(total, 1));

/**
 * What a row shows on its right: the stat the tab and ORDER sort by, a line
 * under it, and whether the stat is good (BEST) or bad (a miss stat).
 */
export function rowMeta(
  entry: WordbookEntry,
  tab: WordbookTab,
  order: WordbookOrder,
): { main: string; sub: string; tone: "good" | "bad" | null } {
  const total = entry.right + entry.misses;
  const last = fill(s.lastWhen, { when: whenText(entry.lastMissedAt) });

  if (tab === "best") {
    return {
      main: fill(s.percent, { n: percent(entry.right, total) }),
      sub: fill(s.rightOf, { right: entry.right, total }),
      tone: "good",
    };
  }

  switch (order) {
    case "most":
      return { main: missesText(entry.misses), sub: last, tone: "bad" };
    case "slowest":
      return {
        main: secondsText(entry.averageMs),
        sub: s.averageShort,
        tone: "bad",
      };
    case "tooSlow":
      return {
        main: fill(s.tooSlowCount, { n: entry.timeouts }),
        sub: last,
        tone: "bad",
      };
    case "newest":
    case "oldest":
      return {
        main: whenText(entry.lastMissedAt),
        sub: missesText(entry.misses),
        tone: null,
      };
  }
}
