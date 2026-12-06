import { useTranslations } from "next-intl";

import type { DailyLoad } from "@/features/daily/useDailyStatus";
import { type DuelState, missesOf } from "@/game/duel";
import type { Minigame } from "@/game/types";
import type { LanguagePack } from "@/packs/types";

import { Button } from "../../components/ui/Button";
import { DailyResult } from "./DailyResult";
import { DailyReview } from "./DailyReview";

import game from "../duel/game.module.css";
import styles from "./dailyDone.module.css";

/**
 * A daily challenge's end, DAILY DONE (design canvas round 45, option A,
 * boards DdADoneDesk and DdADonePhone): on the board's dark panel, the gold
 * title, the squares with the count right, the flame and DAY <streak> and
 * BACK, beside TO REVIEW on a desktop and above it on a phone; under it the
 * answer strip, disabled.
 */
export function DailyDone({
  state,
  pack,
  minigame,
  load,
  onBack,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigame: Minigame;
  /** Undefined while the streak loads; its `status` is null offline. */
  load: DailyLoad | undefined;
  onBack: () => void;
}) {
  const t = useTranslations();

  const misses = missesOf(state.rounds);

  return (
    <>
      <div className={styles.panel} role="status">
        <div className={styles.side}>
          <span className={styles.title}>{t("daily.done")}</span>
          <DailyResult state={state} load={load} />
          <Button
            variant="outlined"
            className={styles.back}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards.md section 6).
            autoFocus
            onClick={onBack}
          >
            &lt; {t("nav.back")}
          </Button>
        </div>
        {misses.length > 0 && <DailyReview misses={misses} />}
      </div>
      {/* The board keeps its answer strip, its input and GO disabled (dimmed on the board). */}
      {minigame.Controls && (
        <div className={game.controlStrip} inert>
          <minigame.Controls
            pack={pack}
            round={state.round}
            phase={state.phase}
            outcome={state.outcome}
            onSubmit={() => {}}
          />
        </div>
      )}
    </>
  );
}
