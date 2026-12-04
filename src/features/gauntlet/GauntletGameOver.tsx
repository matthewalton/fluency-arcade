import type { DuelState } from "@/game/duel";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import type { PackShell } from "@/packs/types";

import { GameOverPanel } from "../duel/GameOverPanel";
import { GauntletCoach } from "./GauntletCoach";

import styles from "../duel/gameOver.module.css";

/**
 * A Gauntlet run's game over (round 38, option A): the rounds survived, the
 * mode and NEW BEST when the account's best is beaten, START AGAIN, Stik's
 * tip, and the rounds missed to review.
 */
export function GauntletGameOver({
  state,
  pack,
  signedIn,
  onStart,
  onMenu,
  onOpenSignIn,
}: {
  state: DuelState;
  pack: PackShell;
  signedIn: boolean;
  onStart: () => void;
  onMenu: () => void;
  onOpenSignIn?: () => void;
}) {
  const strings = useStrings();
  const s = strings.gauntlet;

  const mode = state.gauntlet?.mode ?? "normal";

  return (
    <GameOverPanel
      state={state}
      pack={pack}
      onStart={onStart}
      onBack={onMenu}
      daily={null}
      startLabel={s.startAgain}
      result={
        <>
          {state.score === 1
            ? s.survivedOne
            : fill(s.survived, { n: state.score })}
          <span className={styles.tag}>{s.modes[mode]}</span>
          {state.newBest && (
            <span className={styles.newBest}>{strings.newBest}</span>
          )}
        </>
      }
      coach={
        <GauntletCoach
          state={state}
          packId={pack.meta.id}
          signedIn={signedIn}
          onOpenSignIn={onOpenSignIn}
        />
      }
    />
  );
}
