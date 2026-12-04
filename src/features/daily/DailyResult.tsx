import { useTranslations } from "next-intl";

import { DAILY_ITEMS } from "@/config/game";
import type { DailyStatus } from "@/features/daily/daily";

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
  const t = useTranslations();

  if (!status) {
    return null;
  }

  return (
    <>
      <span className={styles.phrase}>
        {t("daily.streakNow", { n: status.streak })}
      </span>
      {!status.doneToday && (
        <span className={styles.note}>
          {asked
            ? t("daily.dayChanged")
            : t("daily.notDone", { n: DAILY_ITEMS })}
        </span>
      )}
    </>
  );
}
