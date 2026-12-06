import { DAILY_ITEMS } from "@/config/game";
import type { Translator } from "@/i18n/translator";

import { DuelSkeleton } from "../duel/DuelSkeleton";
import { dailySquares } from "./daily";
import { DailySquares } from "./DailySquares";

import styles from "../duel/game.module.css";

/**
 * The daily challenge while its page or the pack's words load: the duel's
 * frame under DAILY, with the HUD a run starts on (DAILY over a zero score,
 * no hearts of yours, and the day's squares with the first one up next). The
 * page's fallback and `DailyScreen` show the same one, so it stays until the
 * words arrive and nothing moves when they do.
 */
export function DailySkeleton({ t }: { t: Translator }) {
  const squares = dailySquares({
    dailyTotal: DAILY_ITEMS,
    rounds: [],
    phase: "idle",
  });

  return (
    <DuelSkeleton
      t={t}
      plate={t("daily.tag")}
      hud={
        <>
          <div className={styles.hud}>
            <div className={styles.scoreBox}>
              <span className={styles.best}>{t("daily.tag")}</span>
              <span className={styles.scoreRow}>
                <span className={styles.score}>
                  {String(0).padStart(4, "0")}
                </span>
              </span>
            </div>
          </div>
          <DailySquares
            squares={squares}
            label={t("daily.askedAria", { n: 0, total: squares.length })}
          />
        </>
      }
    />
  );
}
