"use client";

import { useEffect, useState } from "react";
import type { DailyStatus } from "@/game/daily";
import { DAILY_ITEMS } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import { loadDailyStatus } from "@/lib/history";
import a from "./account.module.css";
import styles from "./game.module.css";

/**
 * A daily challenge's game over, beside the review list: the streak once the
 * run is in, or that it didn't count because the player ran out of hearts early.
 * `ready` is true once the duel has been sent to word history; `asked`, that
 * every item was asked (so a run that still didn't count crossed midnight).
 */
export function DailyResult({ packId, ready, asked }: { packId: string; ready: boolean; asked: boolean }) {
  const [status, setStatus] = useState<DailyStatus | null>(null);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    loadDailyStatus(packId)
      .then((s) => {
        if (live) setStatus(s);
      })
      .catch(() => {
        // Offline: the streak isn't shown this time.
      });
    return () => {
      live = false;
    };
  }, [packId, ready]);

  if (!status) return null;
  return (
    <div className={a.nudge}>
      <p className={styles.dailyStreak}>{fill(strings.daily.streakNow, { n: status.streak })}</p>
      {!status.doneToday && (
        <p className={a.nudgeText}>
          {asked ? strings.daily.dayChanged : fill(strings.daily.notDone, { n: DAILY_ITEMS })}
        </p>
      )}
    </div>
  );
}
