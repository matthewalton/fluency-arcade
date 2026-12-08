import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Button } from "../../components/ui/Button";
import { ReviewList } from "./ReviewList";

import game from "./game.module.css";
import styles from "./gameOver.module.css";

/** What the panel shows of a game: a duel's, or a Wordbies run's as a duel's. */
type PanelGame = Pick<DuelState, "rounds" | "score" | "practice" | "newBest">;

/** A duel's score, with its PRACTICE tag or NEW BEST. */
function DuelScore({ state }: { state: PanelGame }) {
  const t = useTranslations();

  return (
    <>
      {t("finalScore", { score: state.score })}
      {state.practice ? (
        <span className={styles.tag}>{t("practice.tag")}</span>
      ) : (
        state.newBest && <span className={styles.newBest}>{t("newBest")}</span>
      )}
    </>
  );
}

/** The pack's game-over phrase under the score, if it has one. */
function GameOverPhrase({ pack }: { pack: PackShell }) {
  const target = pack.meta.target;

  return (
    pack.feedback.gameOver && (
      <span className={styles.phrase} lang={target.code} dir={target.dir}>
        {pack.feedback.gameOver}
      </span>
    )
  );
}

/**
 * A solo duel's game over, in the board's place (design canvas, review option
 * 1): the score and play again, Stik's tip, then every round lost as one
 * list to review (or the game's own list, `review`).
 */
export function GameOverPanel({
  state,
  pack,
  onStart,
  coach,
  result,
  startLabel,
  link,
  review,
}: {
  state: PanelGame;
  pack: PackShell;
  onStart: () => void;
  /** Stik's coach row, between the result and the review list. */
  coach: ReactNode;
  /** A Gauntlet run's result (rounds survived, its mode and NEW BEST), in place of the score. */
  result?: ReactNode;
  startLabel?: string;
  /** A secondary link under the start button (Gauntlet's LEADERBOARD). */
  link?: ReactNode;
  /** In place of the rounds lost: Wordbies' GOT THROUGH; false when it has none. */
  review?: ReactNode;
}) {
  const t = useTranslations();

  const misses = missesOf(state.rounds);
  const list = review ?? (misses.length > 0 && <ReviewList misses={misses} />);

  return (
    <div className={styles.panel} role="status">
      <div className={styles.column}>
        <div className={`${styles.header} ${list ? "" : styles.alone}`}>
          <span className={styles.title}>{t("gameOver")}</span>
          <span className={styles.summary}>
            <span className={styles.score}>
              {result ?? <DuelScore state={state} />}
            </span>
            <GameOverPhrase pack={pack} />
          </span>
          <span className={styles.action}>
            <Button
              variant="primary"
              className={`${game.goldButton} ${styles.start}`}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards.md section 6).
              autoFocus
              onClick={onStart}
            >
              {startLabel ?? t("start")}
            </Button>
            {link}
          </span>
        </div>
        {coach}
        {list}
      </div>
    </div>
  );
}
