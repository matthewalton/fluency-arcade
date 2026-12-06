import {
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import {
  raceMisses,
  raceRounds,
} from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/Button";
import { GameOverCoach } from "@/features/coach/GameOverCoach";

import { RaceReview } from "./RaceReview";

import game from "@/features/duel/game.module.css";
import go from "@/features/duel/gameOver.module.css";

import r from "./race.module.css";

/**
 * A run's game over (board TrOver), in the board's place as every game's
 * is: TIME'S UP with the WPM, accuracy and words typed, START to play again,
 * Stik's tip, then the mistyped words to review.
 */
export function RaceGameOver({
  state,
  pack,
  signedIn,
  onStart,
  onOpenSignIn,
}: {
  state: RaceState;
  pack: LanguagePack;
  signedIn: boolean;
  onStart: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  const { wpm, accuracy, finished } = raceScore(state);
  const misses = raceMisses(state);

  return (
    <div className={go.panel} role="status">
      <div className={go.column}>
        <div className={`${go.header} ${misses.length === 0 ? go.alone : ""}`}>
          <span className={go.title}>{t("race.timesUp")}</span>
          <span className={go.summary}>
            <span className={go.score}>
              {t("race.result", { wpm, accuracy })}
              {state.newBest && (
                <span className={go.newBest}>{t("newBest")}</span>
              )}
            </span>
            <span className={r.overWords}>
              {finished === 1
                ? t("race.oneWord")
                : t("race.words", { n: finished })}
              {state.best != null &&
                !state.newBest &&
                ` · ${t("race.best", { n: state.best })}`}
            </span>
          </span>
          <span className={go.action}>
            <Button
              variant="primary"
              className={`${game.goldButton} ${go.start}`}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards.md section 6).
              autoFocus
              onClick={onStart}
            >
              {t("start")}
            </Button>
          </span>
        </div>
        <GameOverCoach
          game={{
            startedAt: state.startedAt,
            rounds: raceRounds(state),
            newBest: state.newBest,
            dailyDone: null,
          }}
          pack={pack}
          signedIn={signedIn}
          daily={null}
          onOpenSignIn={onOpenSignIn}
        />
        {misses.length > 0 && <RaceReview misses={misses} pack={pack} />}
      </div>
    </div>
  );
}
