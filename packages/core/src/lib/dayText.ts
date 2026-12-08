const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Whole days between a date and today, by the player's local calendar.
 * Hand-written: the platform has no calendar-day difference until Temporal
 * ships in every browser, and plain ms / DAY_MS miscounts across midnight.
 */
function daysSince(d: Date): number {
  const day = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();

  return Math.max(0, Math.round((day(new Date()) - day(d)) / DAY_MS));
}

/** The day words' interface text: an app's translator (next-intl's on the web, use-intl's in the mobile app), which reads these keys. */
type DayCopy = (
  key: "days.today" | "days.yesterday" | "days.ago",
  values?: Record<string, string | number>,
) => string;

/**
 * A day as TODAY, YESTERDAY or "3 DAYS AGO", from the interface text: not
 * `Intl.RelativeTimeFormat`, which the mobile app's JavaScript engine
 * (Hermes) doesn't have.
 */
export function dayText(d: Date, t: DayCopy): string {
  const n = daysSince(d);

  if (n === 0) {
    return t("days.today");
  }

  return n === 1 ? t("days.yesterday") : t("days.ago", { n });
}

/** TODAY, or the short month and day ("NOV 26") in the interface language `lang`. */
export function dateText(d: Date, lang: string, t: DayCopy): string {
  if (daysSince(d) === 0) {
    return t("days.today");
  }

  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" })
    .format(d)
    .toUpperCase();
}

/**
 * TODAY, or the day before the short month ("21 NOV") whatever the interface
 * language `lang` puts first: the Wordbook card's dates read day first.
 */
export function dayDateText(d: Date, lang: string, t: DayCopy): string {
  if (daysSince(d) === 0) {
    return t("days.today");
  }

  const parts = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
  }).formatToParts(d);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  return `${part("day")} ${part("month")}`.toUpperCase();
}
