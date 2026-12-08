import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getTranslations } from "next-intl/server";

import { points, rightPlot, solidPlot, trendPlot } from "./chartPlots";
import { TrendCard } from "./TrendCard";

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

/** SOLID ITEMS: how many items were SOLID at each point, with the count now and its change over the window. */
export async function SolidChart({ window, series }: Props) {
  const t = await getTranslations();
  const per = t(`progressPage.per.${window}`);
  const change = series?.solidChange ?? null;
  const plot = series
    ? await trendPlot(window, series, per, solidPlot)
    : "loading";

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
  const per = t(`progressPage.per.${window}`);
  const now = points(series?.window.right ?? null);
  const then = points(series?.before?.right ?? null);
  const plot = series
    ? await trendPlot(window, series, per, rightPlot)
    : "loading";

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
