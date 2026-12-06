import {
  CLOCK_ROWS,
  CROSS_ROWS,
  TICK_ROWS,
} from "@fluency-arcade/core/config/pixelArt";

import styles from "./gameOver.module.css";

/** A 7 × 7 pixel icon: each run of filled pixels in a row is one rect. */
function Icon({ rows, fill }: { rows: readonly string[]; fill: string }) {
  return (
    <svg
      viewBox="0 0 7 7"
      className={styles.icon}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Index keys: the art is fixed. */}
      {rows.flatMap((row, y) =>
        [...row.matchAll(/1+/g)].map((run) => (
          <rect
            key={`${y}-${run.index}`}
            x={run.index}
            y={y}
            width={run[0].length}
            height={1}
            fill={fill}
          />
        )),
      )}
    </svg>
  );
}

/** Beside the accepted answer. */
export function TickIcon() {
  return <Icon rows={TICK_ROWS} fill="var(--player-ink)" />;
}

/** Beside the answer the player gave. */
export function CrossIcon() {
  return <Icon rows={CROSS_ROWS} fill="var(--wrong-ink)" />;
}

/** Beside TOO SLOW. */
export function ClockIcon() {
  return <Icon rows={CLOCK_ROWS} fill="var(--muted)" />;
}
