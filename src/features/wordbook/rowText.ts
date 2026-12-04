import type { WordbookEntry } from "@/features/wordbook/server/data/wordbookTotals";
import type {
  WordbookOrder,
  WordbookTab,
} from "@/features/wordbook/wordbookFilter";
import type { Strings } from "@/i18n/en";
import { fill } from "@/i18n/fill";
import { dayText } from "@/lib/dates";

type WordbookText = Strings["wordbook"];

/** A day as `dayText` gives it in the interface language; a dash when there is none. */
const whenText = (d: Date | null, s: WordbookText, lang: string): string =>
  d ? dayText(d, lang) : s.none;

export const secondsText = (ms: number | null, s: WordbookText) =>
  ms == null ? s.none : fill(s.seconds, { n: (ms / 1000).toFixed(1) });

const missesText = (n: number, s: WordbookText) =>
  n === 1 ? s.oneMiss : fill(s.misses, { n });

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
  { wordbook: s }: Strings,
  /** The interface language, for the dates. */
  lang: string,
): { main: string; sub: string; tone: "good" | "bad" | null } {
  const total = entry.right + entry.misses;
  const last = fill(s.lastWhen, {
    when: whenText(entry.lastMissedAt, s, lang),
  });

  if (tab === "best") {
    return {
      main: fill(s.percent, { n: percent(entry.right, total) }),
      sub: fill(s.rightOf, { right: entry.right, total }),
      tone: "good",
    };
  }

  switch (order) {
    case "most":
      return { main: missesText(entry.misses, s), sub: last, tone: "bad" };
    case "slowest":
      return {
        main: secondsText(entry.averageMs, s),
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
        main: whenText(entry.lastMissedAt, s, lang),
        sub: missesText(entry.misses, s),
        tone: null,
      };
  }
}
