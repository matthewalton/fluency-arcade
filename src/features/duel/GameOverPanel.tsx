import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { type DuelState, isDailyDone, missesOf } from "@/game/duel";
import type { PackShell } from "@/packs/types";

import { Button } from "../../components/ui/Button";
import { ReviewList } from "./ReviewList";

import game from "./game.module.css";
import styles from "./gameOver.module.css";

/** A duel's score, with its PRACTICE or DAILY tag, or NEW BEST. */
function DuelScore({ state }: { state: DuelState }) {
  const t = useTranslations();

  const tag = state.practice
    ? t("practice.tag")
    : state.dailyTotal != null
      ? t("daily.tag")
      : null;

  return (
    <>
      {t("finalScore", { score: state.score })}
      {tag ? (
        <span className={styles.tag}>{tag}</span>
      ) : (
        state.newBest && <span className={styles.newBest}>{t("newBest")}</span>
      )}
    </>
  );
}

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
  result,
  startLabel,
}: {
  state: DuelState;
  pack: PackShell;
  onStart: () => void;
  onBack: () => void;
  /** A daily challenge's streak, in place of the pack's game-over phrase. */
  daily: ReactNode;
  /** Stik's coach row, between the result and the review list. */
  coach: ReactNode;
  /** A Gauntlet run's result (rounds survived, its mode and NEW BEST), in place of the score. */
  result?: ReactNode;
  startLabel?: string;
}) {
  const t = useTranslations();

  const target = pack.meta.target;
  const misses = missesOf(state.rounds);

  return (
    <div className={styles.panel} role="status">
      <div className={styles.column}>
        <div
          className={`${styles.header} ${misses.length === 0 ? styles.alone : ""}`}
        >
          <span className={styles.title}>{t("gameOver")}</span>
          <span className={styles.summary}>
            <span className={styles.score}>
              {result ?? <DuelScore state={state} />}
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
                &lt; {t("nav.back")}
              </Button>
            ) : (
              <Button
                variant="primary"
                className={`${game.goldButton} ${styles.start}`}
                // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards.md section 6).
                autoFocus
                onClick={onStart}
              >
                {startLabel ?? t("start")}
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
