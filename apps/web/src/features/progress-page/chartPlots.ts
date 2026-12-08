import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getLocale, getTranslations } from "next-intl/server";

import { barHeights, rightLow, roundUp } from "./chartScale";
import { dayText, monthText } from "./progressText";
import type { Plot } from "./TrendCard";

/** The dates under a plot. */
type Frame = { xStart: string; xEnd: string };

/** A plot with its first and last values as the chart reads them, for an opened row's "from → to". */
export type BuiltPlot = Plot & { from: string; to: string };

/** Shares 0 to 1 as whole points; null stays null. */
export const points = (v: number | null) =>
  v === null ? null : Math.round(v * 100);

/** Milliseconds as seconds to one place; null stays null. */
export const seconds = (ms: number | null) =>
  ms === null ? null : Math.round(ms / 100) / 10;

const firstShown = <T>(values: readonly (T | null)[]) =>
  values.find((v) => v !== null) ?? null;

/** SOLID ITEMS' plot: the items SOLID at each point. `per` names the points in its aria label. */
export async function solidPlot(
  series: ProgressSeries,
  frame: Frame,
  per: string,
): Promise<BuiltPlot> {
  const t = await getTranslations();
  const values = series.points.map((pt) => pt.solid);
  const high = roundUp(values, 1);
  const from = t("progressPage.count", { n: values.at(0) ?? 0 });
  const to = t("progressPage.count", { n: values.at(-1) ?? 0 });

  return {
    ...frame,
    heights: barHeights(values, 0, high),
    yTop: t("progressPage.count", { n: high }),
    yBot: t("progressPage.count", { n: 0 }),
    aria: t("progressPage.solid.aria", { per, first: from, last: to }),
    from,
    to,
  };
}

/** RIGHT ANSWERS' plot: the share right at each point, none where nothing was answered. */
export async function rightPlot(
  series: ProgressSeries,
  frame: Frame,
  per: string,
): Promise<BuiltPlot> {
  const t = await getTranslations();
  const values = series.points.map((pt) => points(pt.right));
  const low = rightLow(values);
  const pct = (n: number | null) =>
    n === null ? t("progressPage.noAnswers") : t("progressPage.percent", { n });
  const from = pct(firstShown(values));
  const to = pct(values.at(-1) ?? null);

  return {
    ...frame,
    heights: barHeights(values, low, 100),
    yTop: t("progressPage.percent", { n: 100 }),
    yBot: t("progressPage.percent", { n: low }),
    aria: t("progressPage.right.aria", { per, first: from, last: to }),
    from,
    to,
  };
}

/** SPEED's plot: the average time of right answers (bars) and the share too slow (squares) at each point. */
export async function speedPlot(
  series: ProgressSeries,
  frame: Frame,
  per: string,
): Promise<BuiltPlot> {
  const t = await getTranslations();
  const secs = series.points.map((pt) => seconds(pt.speedMs));
  const slow = series.points.map((pt) => points(pt.tooSlow));
  const high = roundUp(secs, 1);
  const high2 = roundUp(slow, 10);
  const s = (n: number | null) =>
    n === null ? t("progressPage.noAnswers") : t("progressPage.seconds", { n });
  const pct = (n: number | null) =>
    n === null ? t("progressPage.noAnswers") : t("progressPage.percent", { n });
  const from = s(firstShown(secs));
  const to = s(secs.at(-1) ?? null);

  return {
    ...frame,
    heights: barHeights(secs, 0, high),
    marks: slow.map((v) => (v === null ? null : v / high2)),
    yTop: t("progressPage.axisSeconds", { n: high }),
    yBot: t("progressPage.axisSeconds", { n: 0 }),
    y2: [
      t("progressPage.percent", { n: high2 }),
      t("progressPage.percent", { n: 0 }),
    ],
    aria: t("progressPage.speed.aria", {
      per,
      first: from,
      last: to,
      firstSlow: pct(firstShown(slow)),
      lastSlow: pct(slow.at(-1) ?? null),
    }),
    from,
    to,
  };
}

/**
 * A trend chart's plot for `window`: "loading" while `series` loads (null),
 * "firstWeek" in its first week, else `build`'s plot over the dates under
 * it. `per` names the points in its aria label.
 */
export async function trendPlot(
  window: ProgressWindow,
  series: ProgressSeries | null,
  per: string,
  build: (s: ProgressSeries, frame: Frame, per: string) => Promise<BuiltPlot>,
) {
  const t = await getTranslations();
  const lang = await getLocale();

  if (!series) {
    return "loading" as const;
  }

  if (series.firstWeek) {
    return "firstWeek" as const;
  }

  const now = series.points.at(-1)?.end ?? new Date(0);
  const first = series.points.at(0)?.end ?? now;

  return build(
    series,
    {
      xStart:
        window === "all"
          ? monthText(series.since ?? first, now, lang)
          : dayText(first, now, lang),
      xEnd: t(`progressPage.now.${window}`),
    },
    per,
  );
}
