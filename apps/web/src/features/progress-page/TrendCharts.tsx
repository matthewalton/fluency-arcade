import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getLocale, getTranslations } from "next-intl/server";

import { barHeights, rightLow, roundUp } from "./chartScale";
import { dayText, monthText } from "./progressText";
import { type Plot, TrendCard } from "./TrendCard";

import p from "./progress.module.css";

export type Props = {
  window: ProgressWindow;
  /** Null while loading. */
  series: ProgressSeries | null;
};

/** A change, green when it is good (up, or down for SPEED's lower-is-better figures). */
export function Change({ text, good }: { text: string; good: boolean }) {
  return <span className={good ? p.change : p.changeDown}>{text}</span>;
}

/** Shares 0 to 1 as whole points; null stays null. */
export const points = (v: number | null) =>
  v === null ? null : Math.round(v * 100);

/** What every trend chart's plot needs besides its values: the dates under it, or why there is none. */
export async function plotFrame(
  window: ProgressWindow,
  series: ProgressSeries | null,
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

  return {
    xStart:
      window === "all"
        ? monthText(series.since ?? first, now, lang)
        : dayText(first, now, lang),
    xEnd: t(`progressPage.now.${window}`),
  };
}

/** SOLID ITEMS: how many items were SOLID at each point, with the count now and its change over the window. */
export async function SolidChart({ window, series }: Props) {
  const t = await getTranslations();
  const frame = await plotFrame(window, series);
  const per = t(`progressPage.per.${window}`);
  const values = series?.points.map((pt) => pt.solid) ?? [];
  const high = roundUp(values, 1);
  const change = series?.solidChange ?? null;

  const plot: Plot | typeof frame =
    typeof frame === "string"
      ? frame
      : {
          ...frame,
          heights: barHeights(values, 0, high),
          yTop: t("progressPage.count", { n: high }),
          yBot: t("progressPage.count", { n: 0 }),
          aria: t("progressPage.solid.aria", {
            per,
            first: values.at(0) ?? 0,
            last: values.at(-1) ?? 0,
          }),
        };

  return (
    <TrendCard
      name={t("progressPage.solid.name")}
      solidMark
      figures={
        series && (
          <span className={p.figures}>
            <span className={p.value}>
              {t("progressPage.count", { n: series.solid })}
            </span>
            {series.firstWeek ? (
              <span className={p.firstWeekTag}>
                {t("progressPage.firstWeek")}
              </span>
            ) : (
              window !== "all" &&
              change !== null && (
                <Change
                  text={t(`progressPage.change.${window}`, { n: change })}
                  good={change >= 0}
                />
              )
            )}
          </span>
        )
      }
      plot={plot}
      firstWeekLine={t("progressPage.firstWeekChart")}
      caption={t("progressPage.solid.caption", { per })}
      meaning={t("progressPage.solid.meaning")}
    />
  );
}

/** RIGHT ANSWERS: the share right at each point, with the window's share and its change on the window before. */
export async function RightChart({ window, series }: Props) {
  const t = await getTranslations();
  const frame = await plotFrame(window, series);
  const per = t(`progressPage.per.${window}`);
  const values = series?.points.map((pt) => points(pt.right)) ?? [];
  const low = rightLow(values);
  const now = points(series?.window.right ?? null);
  const then = points(series?.before?.right ?? null);
  const pct = (n: number | null) =>
    n === null ? t("progressPage.noAnswers") : t("progressPage.percent", { n });

  const plot: Plot | typeof frame =
    typeof frame === "string"
      ? frame
      : {
          ...frame,
          heights: barHeights(values, low, 100),
          yTop: t("progressPage.percent", { n: 100 }),
          yBot: t("progressPage.percent", { n: low }),
          aria: t("progressPage.right.aria", {
            per,
            first: pct(values.find((v) => v !== null) ?? null),
            last: pct(values.at(-1) ?? null),
          }),
        };

  return (
    <TrendCard
      name={t("progressPage.right.name")}
      figures={
        series && (
          <span className={p.figures}>
            <span className={p.value}>
              {now === null
                ? t("progressPage.none")
                : t("progressPage.percent", { n: now })}
            </span>
            {series.firstWeek ? (
              <span className={p.firstWeekTag}>
                {t("progressPage.firstWeek")}
              </span>
            ) : (
              window !== "all" &&
              now !== null &&
              then !== null && (
                <Change
                  text={t(`progressPage.change.${window}`, { n: now - then })}
                  good={now >= then}
                />
              )
            )}
          </span>
        )
      }
      plot={plot}
      firstWeekLine={t("progressPage.firstWeekChart")}
      caption={`${t("progressPage.right.caption", { per })} ${t(`progressPage.right.gaps.${window}`)}`}
      meaning={t("progressPage.right.meaning")}
    />
  );
}
