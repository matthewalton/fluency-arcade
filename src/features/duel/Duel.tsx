"use client";

import { useMemo } from "react";

import type { Account } from "@/features/account/useAccount";
import { useDailyStatus } from "@/features/daily/useDailyStatus";
import type {
  Difficulty,
  Direction,
  Minigame,
  MinigameOptions,
} from "@/game/types";
import { type DailyRun, useDuel } from "@/game/useDuel";
import { useStrings } from "@/i18n/StringsProvider";
import { leavesOnEscape } from "@/lib/keys";
import { useEscape } from "@/lib/useEscape";
import type { LanguagePack } from "@/packs/types";

import { useSoloDuelSounds } from "../sound/useSoloDuelSounds";
import { DuelBoard } from "./DuelBoard";
import { DuelGameOver } from "./DuelGameOver";
import { DuelModeBar } from "./DuelModeBar";
import { Hud } from "./Hud";
import { KeyboardTip } from "./KeyboardTip.tsx";
import { NamePlate } from "./NamePlate";
import { useKeyboardTip } from "./useKeyboardTip";

import styles from "./game.module.css";

interface DuelProps {
  pack: LanguagePack;
  minigame: Minigame;
  direction: Direction;
  difficulty: Difficulty;
  practice: boolean;
  /** A practice duel's filtered items: only these are drawn; null draws every missed item. */
  practiceOnly?: readonly string[] | null;
  /** Set for the daily challenge: the day whose set is asked. Keep it stable between renders. */
  daily?: DailyRun | null;
  onMenu: () => void;
  account: Account;
  /** Opens the sign-in dialog for a guest's coach tip; absent where guests never play (the daily challenge). */
  onOpenSignIn?: () => void;
}

/** One duel: the ready screen, the rounds and game over; Escape is BACK outside a live round. A daily challenge is the day's fixed set. */
export function Duel({
  pack,
  minigame,
  direction,
  difficulty,
  practice,
  practiceOnly = null,
  daily = null,
  onMenu,
  account,
  onOpenSignIn,
}: DuelProps) {
  const strings = useStrings();

  const opts: MinigameOptions = useMemo(
    () => ({ direction, difficulty }),
    [direction, difficulty],
  );
  const { state, fuseLit, settled, start, submit, spoken } = useDuel(
    pack,
    minigame,
    opts,
    practice,
    daily,
    practiceOnly,
  );

  const tip = useKeyboardTip(minigame, state.round.answerLang, start);

  useSoloDuelSounds(state, fuseLit);
  useEscape(onMenu, { enabled: leavesOnEscape(state.phase) });
  const lost = state.hurtKey > 0;
  const dailyLoad = useDailyStatus(pack.meta.id, daily != null && settled);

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
        <NamePlate
          name={
            daily
              ? strings.daily.tag
              : (strings.modes[minigame.id] ?? minigame.id).toUpperCase()
          }
        />
        <Hud state={state} />
        {state.phase === "gameOver" ? (
          <DuelGameOver
            state={state}
            pack={pack}
            settled={settled}
            signedIn={account.user != null}
            daily={daily != null}
            dailyLoad={dailyLoad}
            onStart={tip.onStart}
            onMenu={onMenu}
            onOpenSignIn={onOpenSignIn}
          />
        ) : (
          <DuelBoard
            state={state}
            pack={pack}
            minigame={minigame}
            fuseLit={fuseLit}
            onStart={tip.onStart}
            onSubmit={submit}
            onSpoken={spoken}
          />
        )}
      </div>
      <KeyboardTip language={tip.language} onDone={tip.close} />
    </main>
  );
}
