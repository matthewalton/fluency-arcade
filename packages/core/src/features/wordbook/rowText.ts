/** A row's interface text: an app's translator (next-intl's on the web, use-intl's in the mobile app), which reads these keys. */
type RowCopy = (
  key: `wordbook.${"none" | "seconds"}`,
  values?: Record<string, string>,
) => string;

export const secondsText = (ms: number | null, t: RowCopy) =>
  ms == null
    ? t("wordbook.none")
    : t("wordbook.seconds", { n: (ms / 1000).toFixed(1) });

export const percent = (right: number, total: number) =>
  Math.round((100 * right) / Math.max(total, 1));
