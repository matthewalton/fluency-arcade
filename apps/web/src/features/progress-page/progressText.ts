/**
 * The Progress page's dates, in the interface language and in UTC, the
 * calendar the server draws its months in (`progressSeries`).
 */

const upper = (d: Date, options: Intl.DateTimeFormatOptions, lang: string) =>
  new Intl.DateTimeFormat(lang, { ...options, timeZone: "UTC" })
    .format(d)
    .toUpperCase();

/** A day, "MAY 12", with its year when it isn't the year of `now`. */
export const dayText = (d: Date, now: Date, lang: string) =>
  upper(
    d,
    d.getUTCFullYear() === now.getUTCFullYear()
      ? { day: "numeric", month: "short" }
      : { day: "numeric", month: "short", year: "numeric" },
    lang,
  );

/** A month, "MAY", with its year when it isn't the year of `now`. */
export const monthText = (d: Date, now: Date, lang: string) =>
  upper(
    d,
    d.getUTCFullYear() === now.getUTCFullYear()
      ? { month: "short" }
      : { month: "short", year: "numeric" },
    lang,
  );
