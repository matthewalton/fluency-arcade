import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getTranslations } from "next-intl/server";

import {
  type BuiltPlot,
  rightPlot,
  solidPlot,
  speedPlot,
  trendPlot,
} from "./chartPlots";
import { Bars } from "./TrendCard";

import b from "./breakdown.module.css";
import p from "./progress.module.css";

/** One of an opened row's charts: its name and first → last value, the plot (or the first week's line), then its caption and what it means. */
async function MiniChart({
  name,
  plot,
  speed = false,
  caption,
  meaning,
}: {
  name: string;
  plot: BuiltPlot | "firstWeek";
  speed?: boolean;
  caption: string;
  meaning: string;
}) {
  const t = await getTranslations();

  return (
    <figure className={b.mini}>
      <span className={b.miniHead}>
        <span className={b.miniName}>{name}</span>
        {plot !== "firstWeek" && (
          <span className={b.ends}>
            {t("progressPage.breakdown.ends", {
              first: plot.from,
              last: plot.to,
            })}
          </span>
        )}
      </span>
      {plot === "firstWeek" ? (
        <p className={b.miniFirstWeek}>
          {t("progressPage.breakdown.firstWeek")}
        </p>
      ) : (
        <div
          className={`${p.plot} ${speed ? p.plotTwoAxes : ""} ${b.miniPlot}`}
        >
          <Bars plot={plot} speed={speed} />
        </div>
      )}
      <figcaption className={`${p.caption} ${b.miniCaption}`}>
        <span>{caption}</span>
        <span className={p.meaning}>{meaning}</span>
      </figcaption>
    </figure>
  );
}

/**
 * An opened row's three charts (board Pg53DTable): SOLID ITEMS, RIGHT
 * ANSWERS and SPEED with its too slow squares, each over the page's window
 * for the row alone, captioned with what it shows and what it means.
 * `where` names the row in the captions ("in Word Strike").
 */
export async function RowCharts({
  window,
  series,
  where,
}: {
  window: ProgressWindow;
  series: ProgressSeries;
  where: string;
}) {
  const t = await getTranslations();
  const per = t(`progressPage.per.${window}`);
  const named = t("progressPage.breakdown.per", { where, per });
  const plot = (build: Parameters<typeof trendPlot>[3]) =>
    trendPlot(window, series, named, build);

  return (
    <div className={b.charts}>
      <MiniChart
        name={t("progressPage.solid.name")}
        plot={await plot(solidPlot)}
        caption={t("progressPage.breakdown.solidCaption", { where, per })}
        meaning={t("progressPage.solid.meaning")}
      />
      <MiniChart
        name={t("progressPage.right.name")}
        plot={await plot(rightPlot)}
        caption={`${t("progressPage.breakdown.rightCaption", { where, per })} ${t(`progressPage.right.gaps.${window}`)}`}
        meaning={t("progressPage.right.meaning")}
      />
      <MiniChart
        name={t("progressPage.speed.name")}
        plot={await plot(speedPlot)}
        speed
        caption={t("progressPage.breakdown.speedCaption", { where, per })}
        meaning={t("progressPage.speed.meaning")}
      />
    </div>
  );
}
