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

/** A day as TODAY, YESTERDAY or "3 DAYS AGO", in the interface language `lang`. */
export const dayText = (d: Date, lang: string): string =>
  new Intl.RelativeTimeFormat(lang, { numeric: "auto" })
    .format(-daysSince(d), "day")
    .toUpperCase();

/** TODAY, or the short month and day ("NOV 26"), in the interface language `lang`. */
export function dateText(d: Date, lang: string): string {
  if (daysSince(d) === 0) {
    return dayText(d, lang);
  }

  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" })
    .format(d)
    .toUpperCase();
}
