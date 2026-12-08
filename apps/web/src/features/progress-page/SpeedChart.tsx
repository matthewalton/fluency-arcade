import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getTranslations } from "next-intl/server";

import { barHeights, roundUp } from "./chartScale";
import { type Plot, TrendCard } from "./TrendCard";
import { Change, plotFrame, points, type Props } from "./TrendCharts";

import p from "./progress.module.css";

/** Milliseconds as seconds to one place; null stays null. */
const seconds = (ms: number | null) =>
  ms === null ? null : Math.round(ms / 100) / 10;

/** SPEED's key: the bars' average time on the left axis, the squares' share too slow on the right. */
async function SpeedKey() {
  const t = await getTranslations();

  return (
    <div className={p.key}>
      <span>
        <span className={p.keyBar} aria-hidden="true" />
        {t("progressPage.speed.timeKey")}
      </span>
      <span>
        <span className={p.keyDot} aria-hidden="true" />
        {t("progressPage.speed.slowKey")}
      </span>
    </div>
  );
}

/** SPEED's figures: the window's average time and share too slow, and their change on the window before. */
async function SpeedFigures({
  window,
  series,
}: {
  window: ProgressWindow;
  series: ProgressSeries;
}) {
  const t = await getTranslations();
  const now = seconds(series.window.speedMs);
  const then = seconds(series.before?.speedMs ?? null);
  const slowNow = points(series.window.tooSlow);
  const slowThen = points(series.before?.tooSlow ?? null);
  const changes = window !== "all" && !series.firstWeek;

  return (
    <span className={p.figures}>
      <span className={p.value}>
        {now === null
          ? t("progressPage.none")
          : t("progressPage.seconds", { n: now })}
      </span>
      {series.firstWeek && (
        <span className={p.firstWeekTag}>{t("progressPage.firstWeek")}</span>
      )}
      {changes && now !== null && then !== null && (
        <Change
          text={t(`progressPage.secondsChange.${window}`, {
            n: Math.round((now - then) * 10) / 10,
          })}
          good={now <= then}
        />
      )}
      <span className={p.second}>
        {slowNow === null
          ? t("progressPage.none")
          : t("progressPage.tooSlow", { n: slowNow })}
        {changes && slowNow !== null && slowThen !== null && (
          <>
            {" "}
            <Change
              text={t("progressPage.pointsChange", { n: slowNow - slowThen })}
              good={slowNow <= slowThen}
            />
          </>
        )}
      </span>
    </span>
  );
}

/**
 * SPEED: the average time of right answers at each point (bars) and the
 * share of all answers too slow (squares), with the window's figures and
 * their change on the window before. Lower is better for both.
 */
export async function SpeedChart({ window, series }: Props) {
  const t = await getTranslations();
  const frame = await plotFrame(window, series);
  const per = t(`progressPage.per.${window}`);
  const secs = series?.points.map((pt) => seconds(pt.speedMs)) ?? [];
  const slow = series?.points.map((pt) => points(pt.tooSlow)) ?? [];
  const high = roundUp(secs, 1);
  const high2 = roundUp(slow, 10);
  const s = (n: number | null) =>
    n === null ? t("progressPage.noAnswers") : t("progressPage.seconds", { n });
  const pct = (n: number | null) =>
    n === null ? t("progressPage.noAnswers") : t("progressPage.percent", { n });

  const plot: Plot | typeof frame =
    typeof frame === "string"
      ? frame
      : {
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
            first: s(secs.find((v) => v !== null) ?? null),
            last: s(secs.at(-1) ?? null),
            firstSlow: pct(slow.find((v) => v !== null) ?? null),
            lastSlow: pct(slow.at(-1) ?? null),
          }),
        };

  return (
    <TrendCard
      name={t("progressPage.speed.name")}
      chartKey={<SpeedKey />}
      twoAxes
      figures={series && <SpeedFigures window={window} series={series} />}
      plot={plot}
      firstWeekLine={t("progressPage.firstWeekChart")}
      caption={t("progressPage.speed.caption", { per })}
      meaning={t("progressPage.speed.meaning")}
    />
  );
}
