"use client";

import type { Account } from "@/features/account/useAccount";
import type { GauntletMode } from "@/features/gauntlet/gauntlet";
import { useGauntlet } from "@/features/gauntlet/useGauntlet";
import type { Minigame } from "@/game/types";
import { useStrings } from "@/i18n/StringsProvider";
import { leavesOnEscape } from "@/lib/keys";
import { useEscape } from "@/lib/useEscape";
import type { LanguagePack } from "@/packs/types";

import { DuelBoard } from "../duel/DuelBoard";
import { DuelModeBar } from "../duel/DuelModeBar";
import { NamePlate } from "../duel/NamePlate";
import { RoundStart } from "../duel/RoundStart";
import { useSoloDuelSounds } from "../sound/useSoloDuelSounds";
import { GauntletGameOver } from "./GauntletGameOver";
import { GauntletHud } from "./GauntletHud";

import styles from "../duel/game.module.css";

/**
 * One Gauntlet run: the ready screen, a random minigame each round behind
 * its start band, played as on its own solo screen, and game over. Escape is
 * BACK outside a live round. `best` is the account's best run in this mode;
 * null for a guest.
 */
export function Gauntlet({
  pack,
  games,
  mode,
  best,
  onMenu,
  account,
  onOpenSignIn,
}: {
  pack: LanguagePack;
  /** The minigames a run deals: those with content for the pack (and, for Listening, a voice). */
  games: readonly Minigame[];
  mode: GauntletMode;
  best: number | null;
  onMenu: () => void;
  account: Account;
  onOpenSignIn: () => void;
}) {
  const strings = useStrings();

  const { state, minigame, fuseLit, start, submit, spoken } = useGauntlet(
    pack,
    games,
    mode,
    best,
  );

  useSoloDuelSounds(state, fuseLit);
  useEscape(onMenu, { enabled: leavesOnEscape(state.phase) });
  const lost = state.hurtKey > 0;
  const run = state.gauntlet;

  return (
    <main className={styles.screen}>
      {lost && (
        <div
          key={state.hurtKey}
          className={styles.hurtFlash}
          aria-hidden="true"
        />
      )}
      <DuelModeBar state={state} onMenu={onMenu} />
      {/* The two jolts are alike; taking turns replays it when hearts break back to back. */}
      <div
        className={`${styles.board} ${lost ? (state.hearts.you % 2 ? styles.boardJolt : styles.boardJoltAgain) : ""}`}
      >
        <NamePlate name={strings.gauntlet.name.toUpperCase()} />
        <GauntletHud state={state} />
        {state.phase === "gameOver" ? (
          <GauntletGameOver
            state={state}
            pack={pack}
            signedIn={account.user != null}
            onStart={start}
            onMenu={onMenu}
            onOpenSignIn={onOpenSignIn}
          />
        ) : run?.intro && state.phase === "playing" ? (
          <RoundStart run={run} />
        ) : (
          <DuelBoard
            state={state}
            pack={pack}
            minigame={minigame}
            fuseLit={fuseLit}
            onStart={start}
            onSubmit={submit}
            onSpoken={spoken}
          />
        )}
      </div>
    </main>
  );
}
