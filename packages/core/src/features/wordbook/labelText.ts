import { dayText } from "../../lib/dayText.ts";
import type { ItemLabel } from "./itemLabel.ts";

/** A labelled row's interface text: an app's translator (next-intl's on the web, use-intl's in the mobile app), which reads these keys. */
type LabelCopy = (
  key:
    | `wordbook.why.${
        | "dueRecall"
        | "dueMissed"
        | "new"
        | "solidDays"
        | "solidWeeks"
        | "solidMonths"
        | "learning"}`
    | `wordbook.${"missedMeta" | "recallMeta" | "seenMeta" | "rightOf" | "lastSeen"}`
    | `days.${"today" | "yesterday" | "ago"}`,
  values?: Record<string, string | number | Date>,
) => string;

const DAY_MS = 86_400_000;

/** A recall chance (0 to 1) as a whole percent. */
export const recallPercent = (recall: number) => Math.round(recall * 100);

/** How long a SOLID item should stay with the player: days under two weeks, weeks under two months, else months. */
function stayText(days: number, t: LabelCopy): string {
  if (days < 14) {
    return t("wordbook.why.solidDays", { n: Math.round(days) });
  }

  return days < 60
    ? t("wordbook.why.solidWeeks", { n: Math.round(days / 7) })
    : t("wordbook.why.solidMonths", { n: Math.round(days / 30) });
}

/** An opened row's WHY line: the reason for the item's label, as of `now`. */
export function whyText(label: ItemLabel, now: Date, t: LabelCopy): string {
  switch (label.label) {
    case "due":
      return label.missedAt
        ? t("wordbook.why.dueMissed", { at: label.missedAt })
        : t("wordbook.why.dueRecall", { n: recallPercent(label.recall) });
    case "new":
      return t("wordbook.why.new", { n: label.answers });
    case "solid":
      return stayText(label.stability, t);
    case "learning":
      return t("wordbook.why.learning", {
        n: Math.max(
          1,
          Math.round((label.due.getTime() - now.getTime()) / DAY_MS),
        ),
      });
  }
}

/**
 * What a labelled row shows on its right: a missed DUE item's MISSED and the
 * day, any other DUE item's recall chance, NEW's answers so far, and LEARNING
 * and SOLID's right answers out of all; with whether that reads bad or good.
 */
export function labelMeta(
  label: ItemLabel,
  entry: { right: number; misses: number; lastAt: Date },
  t: LabelCopy,
): { main: string; sub: string; tone: "good" | "bad" | null } {
  const lastSeen = t("wordbook.lastSeen", { when: dayText(entry.lastAt, t) });
  const rightOf = t("wordbook.rightOf", {
    right: entry.right,
    total: entry.right + entry.misses,
  });

  switch (label.label) {
    case "due":
      return label.missedAt
        ? {
            main: t("wordbook.missedMeta"),
            sub: dayText(label.missedAt, t),
            tone: "bad",
          }
        : {
            main: t("wordbook.recallMeta", { n: recallPercent(label.recall) }),
            sub: lastSeen,
            tone: "bad",
          };
    case "new":
      return {
        main: t("wordbook.seenMeta", { n: label.answers }),
        sub: dayText(entry.lastAt, t),
        tone: null,
      };
    case "learning":
      return { main: rightOf, sub: lastSeen, tone: null };
    case "solid":
      return { main: rightOf, sub: lastSeen, tone: "good" };
  }
}
