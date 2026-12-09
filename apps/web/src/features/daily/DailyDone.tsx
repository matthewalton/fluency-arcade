import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import type { DailyLoad } from "@/features/daily/useDailyStatus";

import { Button } from "../../components/ui/Button";
import { DailyResult } from "./DailyResult";
import { DailyReview } from "./DailyReview";

import styles from "./dailyDone.module.css";

/**
 * A daily challenge's end, DAILY DONE (design canvas round 46, option B,
 * boards R46BDesk and R46BPhone): on the white board, the title with the
 * count and the streak under it, BACK at the right of the same row (under
 * it on a phone), then TO REVIEW. No answer strip and no Stik coach row.
 */
export function DailyDone({
  state,
  load,
  onBack,
}: {
  state: DuelState;
  /** Undefined while the streak loads; its `status` is null offline. */
  load: DailyLoad | undefined;
  onBack: () => void;
}) {
  const t = useTranslations();

  const misses = missesOf(state.rounds);

  return (
    <div className={styles.panel} role="status">
      <div className={styles.header}>
        <div className={styles.result}>
          <span className={styles.title}>{t("daily.done")}</span>
          <DailyResult state={state} load={load} />
        </div>
        <Button
          variant="outlined"
          className={styles.back}
          aria-label={t("menuAria")}
          // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards.md section 6).
          autoFocus
          onClick={onBack}
        >
          &lt; {t("nav.back")}
        </Button>
      </div>
      {misses.length > 0 && <DailyReview misses={misses} />}
    </div>
  );
}
