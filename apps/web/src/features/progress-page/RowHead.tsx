import type { BreakdownRow } from "@fluency-arcade/core/features/progress-page/breakdown";
import { getTranslations } from "next-intl/server";

import { points, seconds } from "./chartPlots";
import { barHeights, roundUp } from "./chartScale";

import b from "./breakdown.module.css";
import p from "./progress.module.css";

/** A change this week, green up and red down; the dash when there is none yet. */
async function WeekChange({ n }: { n: number | null }) {
  const t = await getTranslations();

  if (n === null) {
    return (
      <span className={b.noChange}>{t("progressPage.breakdown.noChange")}</span>
    );
  }

  const text = t("progressPage.breakdown.change", { n });

  return (
    <span
      className={n > 0 ? p.change : n < 0 ? p.changeDown : b.noChange}
      aria-label={t("progressPage.breakdown.changeAria", { change: text })}
    >
      {text}
    </span>
  );
}

/** The row's small chart: SOLID items at each point of the window, dashed in its first week. */
function Spark({ row }: { row: BreakdownRow | null }) {
  if (!row?.series) {
    return <span className={row ? b.sparkNone : `${b.spark} ${p.block}`} />;
  }

  if (row.series.firstWeek) {
    return <span className={b.sparkFirstWeek} />;
  }

  const values = row.series.points.map((pt) => pt.solid);
  const heights = barHeights(values, 0, roundUp(values, 1));
  const last = heights.length - 1;

  return (
    <span className={b.spark} aria-hidden="true">
      {heights.map((h, i) => (
        // Fixed while shown: one bar per point, oldest first.
        <span
          key={i}
          className={i === last ? b.sparkNow : b.sparkBar}
          style={{ height: `${String(100 * h)}%` }}
        />
      ))}
    </span>
  );
}

/**
 * One row's line (board Pg53DTable): its name, SOLID now with this week's
 * change, RIGHT over the window with this week's change, SPEED with the
 * share too slow, and its small chart. While loading (`row` null) the
 * numbers and chart are flat blocks; a row never played reads NOT PLAYED YET.
 */
export async function RowHead({
  name,
  row,
}: {
  name: string;
  /** Null while loading. */
  row: BreakdownRow | null;
}) {
  const t = await getTranslations();
  const series = row?.series ?? null;
  const week = row?.week ?? null;
  const right = points(series?.window.right ?? null);
  const speed = seconds(series?.window.speedMs ?? null);
  const slow = points(series?.window.tooSlow ?? null);
  const none = t("progressPage.none");
  // In whole points, as the share right reads.
  const rightChange =
    week?.right == null || week.before === null
      ? null
      : Math.round(100 * week.right) - Math.round(100 * week.before);

  return (
    <>
      <span className={row && !series ? b.nameUnplayed : b.name}>{name}</span>
      {!row && (
        <>
          <span className={`${b.solid} ${p.block} ${b.cellBlock}`} />
          <span className={`${b.right} ${p.block} ${b.cellBlock}`} />
          <span className={`${b.speed} ${p.block} ${b.speedBlock}`} />
        </>
      )}
      {row && !series && (
        <span className={b.notPlayed}>
          {t("progressPage.breakdown.notPlayed")}
        </span>
      )}
      {series && (
        <>
          <span className={b.solid}>
            <span className={b.cellLabel}>
              {t("progressPage.breakdown.solidHead")}
            </span>
            <span className={b.figure}>
              <span className={b.value}>
                {t("progressPage.count", { n: series.solid })}
              </span>
              <WeekChange n={week?.solidChange ?? null} />
            </span>
          </span>
          <span className={b.right}>
            <span className={b.cellLabel}>
              {t("progressPage.breakdown.rightLabel")}
            </span>
            <span className={b.figure}>
              <span className={b.value}>
                {right === null
                  ? none
                  : t("progressPage.percent", { n: right })}
              </span>
              <WeekChange n={rightChange} />
            </span>
          </span>
          <span className={b.speed}>
            <span className={b.cellLabel}>{t("progressPage.speed.name")}</span>
            <span className={b.figure}>
              <span className={b.value}>
                {speed === null
                  ? none
                  : t("progressPage.seconds", { n: speed })}
              </span>
              <span className={b.slow}>
                {slow === null
                  ? none
                  : t("progressPage.breakdown.slow", { n: slow })}
              </span>
            </span>
          </span>
        </>
      )}
      <Spark row={row} />
    </>
  );
}
