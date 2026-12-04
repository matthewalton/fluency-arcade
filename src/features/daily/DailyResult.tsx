import { DAILY_ITEMS } from "@/config/game";
import type { DailyStatus } from "@/features/daily/daily";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import styles from "../duel/gameOver.module.css";

/**
 * A daily challenge's game over, under its score: the streak once the
 * run is in, or that it didn't count because the player ran out of hearts early.
 * `asked` is true when every item was asked (so a run that still didn't count
 * crossed midnight).
 */
export function DailyResult({
  status,
  asked,
}: {
  /** Null while it loads, or offline. */
  status: DailyStatus | null;
  asked: boolean;
}) {
  const strings = useStrings();

  if (!status) {
    return null;
  }

  return (
    <>
      <span className={styles.phrase}>
        {fill(strings.daily.streakNow, { n: status.streak })}
      </span>
      {!status.doneToday && (
        <span className={styles.note}>
          {asked
            ? strings.daily.dayChanged
            : fill(strings.daily.notDone, { n: DAILY_ITEMS })}
        </span>
      )}
    </>
  );
}
