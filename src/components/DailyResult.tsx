"use client";

import { useEffect, useState } from "react";

import { DAILY_ITEMS } from "@/config/game";
import type { DailyStatus } from "@/game/daily";
import { fill, strings } from "@/i18n/strings";
import { loadDailyStatus } from "@/lib/history";

import styles from "./gameOver.module.css";

/**
 * A daily challenge's game over, under its score: the streak once the
 * run is in, or that it didn't count because the player ran out of hearts early.
 * `ready` is true once the duel has been sent to word history; `asked`, that
 * every item was asked (so a run that still didn't count crossed midnight).
 */
export function DailyResult({
  packId,
  ready,
  asked,
}: {
  packId: string;
  ready: boolean;
  asked: boolean;
}) {
  const [status, setStatus] = useState<DailyStatus | null>(null);

  useEffect(() => {
    if (!ready) {
      return;
    }

    let live = true;
    const load = async () => {
      try {
        const s = await loadDailyStatus(packId);

        if (live) {
          setStatus(s);
        }
      } catch {
        // Offline: the streak isn't shown this time.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, ready]);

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
