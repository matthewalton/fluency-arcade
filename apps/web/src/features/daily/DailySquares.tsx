import {
  type DailySquare,
  dailySquares,
} from "@fluency-arcade/core/features/daily/daily";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import styles from "./daily.module.css";

const SQUARE_CLASS: Record<DailySquare, string | undefined> = {
  right: styles.right,
  missed: styles.missed,
  now: styles.now,
  toCome: undefined,
};

/** A daily challenge's squares, one per item (round 45, option A) under the HUD. */
function DailySquares({
  squares,
  label,
}: {
  squares: DailySquare[];
  label: string;
}) {
  return (
    <span role="img" aria-label={label} className={styles.squares}>
      {squares.map((square, i) => (
        // The list is fixed while shown: one square per item of the day's set.
        <span key={i} className={SQUARE_CLASS[square]} />
      ))}
    </span>
  );
}

/** The daily challenge's progress towards its last item, in the stage bar's place. */
export function DailyProgress({ state }: { state: DuelState }) {
  const t = useTranslations();

  const squares = dailySquares(state);

  return (
    <DailySquares
      squares={squares}
      label={t("daily.askedAria", {
        n: state.rounds.length,
        total: squares.length,
      })}
    />
  );
}
