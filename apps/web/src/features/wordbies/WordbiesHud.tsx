import { WORDBIES } from "@fluency-arcade/core/config/game";
import {
  waveOf,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { useTranslations } from "next-intl";

import { HeartRow } from "../../components/ui/PixelHeart";

import styles from "../duel/game.module.css";
import w from "./wordbies.module.css";

/** A score as the four digits the game shows (0110). */
const padScore = (score: number) => String(score).padStart(4, "0");

/** Top of the Wordbies board: your hearts, the wave and an account's best over the score, then the wave bar. */
export function WordbiesHud({ state }: { state: WordbiesState }) {
  const t = useTranslations();

  const { hearts, hurtKey, wave, knocked, best, score } = state;
  const size = waveOf(wave).size;

  return (
    <>
      <div className={styles.hud}>
        <div className={styles.hudSide}>
          <span className={styles.hudLabel}>{t("you")}</span>
          <HeartRow
            count={hearts}
            max={WORDBIES.hearts}
            color="var(--player)"
            breakingIndex={hurtKey ? hearts : null}
            fxKey={hurtKey}
            label={t("heartsAria", {
              who: t("you"),
              n: hearts,
              max: WORDBIES.hearts,
            })}
          />
        </div>
        <div className={styles.scoreBox} aria-live="polite">
          <span className={`${styles.best} ${w.waveLine}`}>
            <span className={w.waveNum}>{t("wordbies.wave", { n: wave })}</span>
            {best != null && (
              <span>{t("best", { score: padScore(best) })}</span>
            )}
          </span>
          <span className={styles.score} aria-label={`${t("score")} ${score}`}>
            {padScore(score)}
          </span>
        </div>
      </div>
      <div
        className={styles.stageProgress}
        role="meter"
        aria-label={t("wordbies.waveBarAria", { n: knocked, max: size })}
        aria-valuemin={0}
        aria-valuemax={size}
        aria-valuenow={knocked}
      >
        {Array.from({ length: size }, (_, i) => (
          <span
            key={i}
            className={i < knocked ? styles.stageChunkOn : undefined}
          />
        ))}
      </div>
    </>
  );
}
