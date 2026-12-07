import { dailySquares } from "@fluency-arcade/core/features/daily/daily";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import type { DailyLoad } from "@/features/daily/useDailyStatus";

import styles from "./daily.module.css";

/** The streak's pixel flame (round 46, R46Kit): orange with a white core, on the gold chip. */
function Flame() {
  return (
    <svg
      viewBox="0 0 7 9"
      className={styles.flame}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M3 0h1v1h-1zM3 1h2v1h-2zM2 2h3v1h-3zM2 3h4v1h-4zM1 4h5v1h-5zM0 5h7v3h-7zM1 8h5v1h-5z"
      />
      <path fill="var(--board)" d="M3 4h1v1h-1zM2 5h3v3h-3zM2 8h3v1h-3z" />
    </svg>
  );
}

/**
 * The streak after the count: the DAY <n> chip once the run is in, and a
 * dot and chip of the same size, hidden, while it loads.
 */
function StreakChip({ streak }: { streak: number | undefined }) {
  const t = useTranslations();

  const loading = streak === undefined ? styles.placeholder : "";

  return (
    <>
      <span className={`${styles.dot} ${loading}`} aria-hidden="true">
        ·
      </span>
      <span
        className={`${styles.streak} ${loading}`}
        aria-hidden={streak === undefined ? true : undefined}
      >
        <Flame />
        {t("daily.day", { n: streak ?? 0 })}
      </span>
    </>
  );
}

/**
 * A daily challenge's result under DAILY DONE: the count right, then the
 * streak chip; offline, the count alone; for a run that crossed midnight,
 * the day-changed note under the count.
 */
export function DailyResult({
  state,
  load,
}: {
  state: DuelState;
  /** Undefined while the streak loads; its `status` is null offline. */
  load: DailyLoad | undefined;
}) {
  const t = useTranslations();

  const squares = dailySquares(state);
  const right = squares.filter((s) => s === "right").length;
  const status = load?.status;
  const dayChanged = status != null && !status.doneToday;

  return (
    <>
      <span className={styles.stats}>
        <span
          role="img"
          aria-label={t("daily.rightAria", { n: right, total: squares.length })}
        >
          {t("daily.count", { n: right, total: squares.length })}
        </span>
        {status !== null && !dayChanged && (
          <StreakChip streak={status?.streak} />
        )}
      </span>
      {dayChanged && (
        <span className={styles.note}>{t("daily.dayChanged")}</span>
      )}
    </>
  );
}
