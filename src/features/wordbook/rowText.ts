import type { WordbookEntry } from "@/features/wordbook/server/data/wordbookTotals";
import type {
  WordbookOrder,
  WordbookTab,
} from "@/features/wordbook/wordbookFilter";
import type { Translator } from "@/i18n/translator";
import { dayText } from "@/lib/dates";

/** A day as `dayText` gives it in the interface language; a dash when there is none. */
const whenText = (d: Date | null, t: Translator, lang: string): string =>
  d ? dayText(d, lang) : t("wordbook.none");

export const secondsText = (ms: number | null, t: Translator) =>
  ms == null
    ? t("wordbook.none")
    : t("wordbook.seconds", { n: (ms / 1000).toFixed(1) });

const missesText = (n: number, t: Translator) =>
  n === 1 ? t("wordbook.oneMiss") : t("wordbook.misses", { n });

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
  t: Translator,
  /** The interface language, for the dates. */
  lang: string,
): { main: string; sub: string; tone: "good" | "bad" | null } {
  const total = entry.right + entry.misses;
  const last = t("wordbook.lastWhen", {
    when: whenText(entry.lastMissedAt, t, lang),
  });

  if (tab === "best") {
    return {
      main: t("wordbook.percent", { n: percent(entry.right, total) }),
      sub: t("wordbook.rightOf", { right: entry.right, total }),
      tone: "good",
    };
  }

  switch (order) {
    case "most":
      return { main: missesText(entry.misses, t), sub: last, tone: "bad" };
    case "slowest":
      return {
        main: secondsText(entry.averageMs, t),
        sub: t("wordbook.averageShort"),
        tone: "bad",
      };
    case "tooSlow":
      return {
        main: t("wordbook.tooSlowCount", { n: entry.timeouts }),
        sub: last,
        tone: "bad",
      };
    case "newest":
    case "oldest":
      return {
        main: whenText(entry.lastMissedAt, t, lang),
        sub: missesText(entry.misses, t),
        tone: null,
      };
  }
}
