import type { Breakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getLocale, getTranslations } from "next-intl/server";

import { CoverageCard } from "./CoverageCard";
import { dayText } from "./progressText";
import type { Progress } from "./server/progressRead";
import { SpeedChart } from "./SpeedChart";
import { RightChart, SolidChart } from "./TrendCharts";
import { WindowSwitch } from "./WindowSwitch";

import p from "./progress.module.css";

/** The pack's language and how long the account has played it: a flat block while loading. */
async function Since({ series }: { series: ProgressSeries | null }) {
  const t = await getTranslations();
  const lang = await getLocale();

  if (!series) {
    return <span className={`${p.block} ${p.sinceBlock}`} />;
  }

  const { since } = series;

  if (!since) {
    return <span className={p.since}>{t("progressPage.firstWeek")}</span>;
  }

  const date = dayText(since, series.points.at(-1)?.end ?? since, lang);

  return (
    <span className={p.since}>
      {series.firstWeek
        ? t("progressPage.firstWeekSince", { date })
        : t("progressPage.since", { date })}
    </span>
  );
}

/**
 * The Progress page's charts for one pack (round 53, option D; the
 * breakdown table under them is `BreakdownTable`): the pack and the window switch over SOLID ITEMS and RIGHT
 * ANSWERS, then SPEED and PACK COVERAGE; two by two on a desktop and
 * tablet, stacked on a phone. While `progress` loads (null) every
 * name, key and caption is in place and the numbers and plots are flat
 * blocks, in the same classes, so nothing moves when they arrive.
 */
export function ProgressView({
  language,
  window,
  by,
  progress,
}: {
  /** The pack's target language, as the interface names it; null in the page's shell, before the pack is read. */
  language: string | null;
  window: ProgressWindow;
  /** The breakdown table's switch, which the window switch keeps. */
  by: Breakdown;
  /** Null while loading. */
  progress: Progress | null;
}) {
  const series = progress?.series ?? null;

  return (
    <>
      <div className={p.head}>
        <p className={p.pack}>
          {language === null ? (
            <span className={`${p.block} ${p.langBlock}`} />
          ) : (
            <span className={p.lang}>{language.toUpperCase()}</span>
          )}
          <Since series={series} />
        </p>
        <WindowSwitch window={window} by={by} />
      </div>
      <div className={p.row}>
        <SolidChart window={window} series={series} />
        <RightChart window={window} series={series} />
      </div>
      <div className={`${p.row} ${p.rowWide}`}>
        <SpeedChart window={window} series={series} />
        <CoverageCard coverage={progress?.coverage ?? null} />
      </div>
    </>
  );
}
