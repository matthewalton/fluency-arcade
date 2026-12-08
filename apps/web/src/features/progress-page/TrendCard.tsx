import type { ReactNode } from "react";

import p from "./progress.module.css";

/** A drawn chart: bar heights 0 to 1 oldest first, the axis ends and its name for screen readers. */
export type Plot = {
  heights: readonly number[];
  /** SPEED's too slow squares, 0 to 1 of the right axis; null where nothing was answered. */
  marks?: readonly (number | null)[];
  yTop: string;
  yBot: string;
  /** The right axis's ends, for the squares. */
  y2?: readonly [string, string];
  xStart: string;
  xEnd: string;
  aria: string;
};

/** The bars, their axis ends and the dates under them. */
export function Bars({ plot, speed }: { plot: Plot; speed: boolean }) {
  const last = plot.heights.length - 1;

  return (
    <>
      <div className={p.yAxis} aria-hidden="true">
        <span>{plot.yTop}</span>
        <span>{plot.yBot}</span>
      </div>
      <div role="img" aria-label={plot.aria} className={p.bars}>
        {plot.heights.map((h, i) => {
          const mark = plot.marks?.[i];

          return (
            // Fixed while shown: one slot per point, oldest first.
            <span key={i} className={p.slot}>
              <span
                className={i === last ? p.barNow : speed ? p.barSpeed : p.bar}
                style={{ height: `${String(100 * h)}%` }}
              />
              {mark != null && (
                <span
                  className={p.dot}
                  style={{ bottom: `${String(100 * mark)}%` }}
                />
              )}
            </span>
          );
        })}
      </div>
      <div className={p.yAxis} aria-hidden="true">
        {plot.y2 && (
          <>
            <span>{plot.y2[0]}</span>
            <span>{plot.y2[1]}</span>
          </>
        )}
      </div>
      <span />
      <div className={p.xAxis} aria-hidden="true">
        <span>{plot.xStart}</span>
        <span>{plot.xEnd}</span>
      </div>
      <span />
    </>
  );
}

/**
 * One captioned trend chart (board Pg53DChart): its name, the window's
 * figures, a key when it has two kinds of mark, the plot, then what it
 * shows and what it means. The name, key and caption render at once; the
 * figures and plot are flat blocks while loading, and in the account's
 * first week a line takes the plot's place.
 */
export function TrendCard({
  name,
  solidMark = false,
  figures,
  chartKey,
  twoAxes = false,
  plot,
  firstWeekLine,
  caption,
  meaning,
}: {
  name: string;
  /** SOLID ITEMS's three filled squares, its label's meter. */
  solidMark?: boolean;
  /** Null while loading. */
  figures: ReactNode | null;
  chartKey?: ReactNode;
  /** SPEED's plot: bars on the left axis, too slow squares on the right. */
  twoAxes?: boolean;
  plot: Plot | "loading" | "firstWeek";
  firstWeekLine: string;
  caption: string;
  meaning: string;
}) {
  return (
    <figure className={p.card}>
      <div className={p.cardHead}>
        <span className={p.name}>
          {solidMark && (
            <span className={p.solidMark} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          )}
          {name}
        </span>
        {figures ?? (
          <span
            className={`${p.block} ${twoAxes ? p.figuresBlockWide : p.figuresBlock}`}
          />
        )}
      </div>
      {chartKey}
      <div className={twoAxes ? `${p.plot} ${p.plotTwoAxes}` : p.plot}>
        {plot === "loading" || plot === "firstWeek" ? (
          <>
            <span />
            {plot === "loading" ? (
              <span className={`${p.block} ${p.plotBlock}`} />
            ) : (
              <div className={p.firstWeek}>
                <p>{firstWeekLine}</p>
              </div>
            )}
            <span />
            <span />
            <span className={p.xAxis} />
            <span />
          </>
        ) : (
          <Bars plot={plot} speed={twoAxes} />
        )}
      </div>
      <figcaption className={p.caption}>
        <span>{caption}</span>
        <span className={p.meaning}>{meaning}</span>
      </figcaption>
    </figure>
  );
}
