import { Button } from "@/components/ui/Button";
import { GameOverCoach } from "@/features/coach/GameOverCoach";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack } from "@/packs/types";

import { raceScore, type RaceState } from "./race";
import { RaceReview } from "./RaceReview";
import { raceMisses, raceRounds } from "./raceRounds";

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
  settled,
  signedIn,
  onStart,
  onOpenSignIn,
}: {
  state: RaceState;
  pack: LanguagePack;
  settled: boolean;
  signedIn: boolean;
  onStart: () => void;
  onOpenSignIn: () => void;
}) {
  const strings = useStrings();

  const { wpm, accuracy, finished } = raceScore(state);
  const misses = raceMisses(state);
  const s = strings.race;

  return (
    <div className={go.panel} role="status">
      <div className={go.column}>
        <div className={`${go.header} ${misses.length === 0 ? go.alone : ""}`}>
          <span className={go.title}>{s.timesUp}</span>
          <span className={go.summary}>
            <span className={go.score}>
              {fill(s.result, { wpm, accuracy })}
              {state.newBest && (
                <span className={go.newBest}>{strings.newBest}</span>
              )}
            </span>
            <span className={r.overWords}>
              {finished === 1 ? s.oneWord : fill(s.words, { n: finished })}
              {state.best != null &&
                !state.newBest &&
                ` · ${fill(s.best, { n: state.best })}`}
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
              {strings.start}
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
          settled={settled}
          signedIn={signedIn}
          daily={null}
          onOpenSignIn={onOpenSignIn}
        />
        {misses.length > 0 && <RaceReview misses={misses} pack={pack} />}
      </div>
    </div>
  );
}
