import { difficultyAt, ladderFill } from "@/features/gauntlet/gauntlet";
import type { DuelState } from "@/game/duel";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { HeartRow } from "../../components/ui/PixelHeart";

import styles from "../duel/game.module.css";
import g from "./gauntlet.module.css";

/**
 * Top of a Gauntlet run's board (round 38, option A): your hearts, BEST and
 * the ROUND, and under them the ladder toward the next difficulty.
 */
export function GauntletHud({ state }: { state: DuelState }) {
  const strings = useStrings();
  const s = strings.gauntlet;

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
          <span className={styles.hudLabel}>{strings.you}</span>
          <HeartRow
            count={hearts.you}
            max={maxHearts}
            color="var(--player)"
            breakingIndex={hurtKey ? hearts.you : null}
            fxKey={hurtKey}
            label={fill(strings.heartsAria, {
              who: strings.you,
              n: hearts.you,
              max: maxHearts,
            })}
          />
        </div>
        <div className={styles.scoreBox} aria-live="polite">
          {best != null && (
            <span className={styles.best}>
              {fill(strings.best, { score: best })}
            </span>
          )}
          <span className={g.roundRow}>
            <span className={g.roundLabel} aria-hidden="true">
              {s.round}
            </span>
            <span
              className={styles.score}
              aria-label={fill(s.roundAria, { n: round })}
            >
              {String(round).padStart(2, "0")}
            </span>
          </span>
        </div>
      </div>
      <div
        className={g.ladder}
        role="img"
        aria-label={fill(s.ladderAria, {
          name: strings.difficulty.names[step],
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
