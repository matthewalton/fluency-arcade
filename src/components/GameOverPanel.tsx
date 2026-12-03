import type { ReactNode } from "react";

import { type DuelState, isDailyDone, missesOf } from "@/game/duel";
import { fill, strings } from "@/i18n/strings";
import type { PackShell } from "@/packs/types";

import { ReviewList } from "./ReviewList";
import { Button } from "./ui/Button";

import game from "./game.module.css";
import styles from "./gameOver.module.css";

/**
 * A solo duel's game over, in the board's place (design canvas, review option
 * 1): the score and play again, Stik's tip, then every round lost as one
 * list to review.
 */
export function GameOverPanel({
  state,
  pack,
  onStart,
  onBack,
  daily,
  coach,
}: {
  state: DuelState;
  pack: PackShell;
  onStart: () => void;
  onBack: () => void;
  /** A daily challenge's streak, in place of the pack's game-over phrase. */
  daily: ReactNode;
  /** Stik's coach row, between the result and the review list. */
  coach: ReactNode;
}) {
  const target = pack.meta.target;
  const misses = missesOf(state.rounds);
  const tag = state.practice
    ? strings.practice.tag
    : state.dailyTotal != null
      ? strings.daily.tag
      : null;

  return (
    <div className={styles.panel} role="status">
      <div className={styles.column}>
        <div
          className={`${styles.header} ${misses.length === 0 ? styles.alone : ""}`}
        >
          <span className={styles.title}>{strings.gameOver}</span>
          <span className={styles.summary}>
            <span className={styles.score}>
              {fill(strings.finalScore, { score: state.score })}
              {tag ? (
                <span className={styles.tag}>{tag}</span>
              ) : (
                state.newBest && (
                  <span className={styles.newBest}>{strings.newBest}</span>
                )
              )}
            </span>
            {daily ??
              (pack.feedback.gameOver && (
                <span
                  className={styles.phrase}
                  lang={target.code}
                  dir={target.dir}
                >
                  {pack.feedback.gameOver}
                </span>
              ))}
          </span>
          <span className={styles.action}>
            {/* A finished daily challenge has nothing to play again. */}
            {isDailyDone(state) ? (
              <Button
                variant="outlined"
                className={styles.back}
                // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards.md section 6).
                autoFocus
                onClick={onBack}
              >
                &lt; {strings.nav.back}
              </Button>
            ) : (
              <Button
                variant="primary"
                className={`${game.goldButton} ${styles.start}`}
                // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards.md section 6).
                autoFocus
                onClick={onStart}
              >
                {strings.start}
              </Button>
            )}
          </span>
        </div>
        {coach}
        {misses.length > 0 && <ReviewList misses={misses} />}
      </div>
    </div>
  );
}
