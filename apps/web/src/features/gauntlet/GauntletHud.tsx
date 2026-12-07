import {
  difficultyAt,
  ladderFill,
} from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import { HeartRow } from "../../components/ui/PixelHeart";

import styles from "../duel/game.module.css";
import g from "./gauntlet.module.css";

/**
 * Top of a Gauntlet run's board (round 38, option A): your hearts, BEST and
 * the ROUND, and under them the ladder toward the next difficulty.
 */
export function GauntletHud({ state }: { state: DuelState }) {
  const t = useTranslations();

  const { hearts, maxHearts, hurtKey, best, phase } = state;
  const round = state.gauntlet?.round ?? 0;
  // The round being played isn't finished until it resolves.
  const finished =
    phase === "resolving" || phase === "gameOver"
      ? round
      : Math.max(0, round - 1);
  const step = difficultyAt(finished + 1);

  return (
    <>
      <div className={styles.hud}>
        <div className={styles.hudSide}>
          <span className={styles.hudLabel}>{t("you")}</span>
          <HeartRow
            count={hearts.you}
            max={maxHearts}
            color="var(--player)"
            breakingIndex={hurtKey ? hearts.you : null}
            fxKey={hurtKey}
            label={t("heartsAria", {
              who: t("you"),
              n: hearts.you,
              max: maxHearts,
            })}
          />
        </div>
        <div className={styles.scoreBox} aria-live="polite">
          {best != null && (
            <span className={styles.best}>{t("best", { score: best })}</span>
          )}
          <span className={g.roundRow}>
            <span className={g.roundLabel} aria-hidden="true">
              {t("gauntlet.round")}
            </span>
            <span
              className={styles.score}
              aria-label={t("gauntlet.roundAria", { n: round })}
            >
              {String(round).padStart(2, "0")}
            </span>
          </span>
        </div>
      </div>
      <div
        className={`${g.ladder} ${state.round.board ? g.ladderOverBoard : ""}`}
        role="img"
        aria-label={t("gauntlet.ladderAria", {
          name: t(`difficulty.names.${step}`),
        })}
      >
        {ladderFill(finished).map((share, i) => (
          <span
            key={i}
            style={{ backgroundSize: `${String(share * 100)}% 100%` }}
          />
        ))}
      </div>
    </>
  );
}
