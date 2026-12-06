import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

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
  onOpenSignIn,
}: {
  state: DuelState;
  pack: PackShell;
  signedIn: boolean;
  onStart: () => void;
  onOpenSignIn?: () => void;
}) {
  const t = useTranslations();

  const mode = state.gauntlet?.mode ?? "normal";

  return (
    <GameOverPanel
      state={state}
      pack={pack}
      onStart={onStart}
      startLabel={t("gauntlet.startAgain")}
      result={
        <>
          {state.score === 1
            ? t("gauntlet.survivedOne")
            : t("gauntlet.survived", { n: state.score })}
          <span className={styles.tag}>{t(`gauntlet.modes.${mode}`)}</span>
          {state.newBest && (
            <span className={styles.newBest}>{t("newBest")}</span>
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
