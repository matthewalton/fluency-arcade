import type { DailyLoad } from "@/features/daily/useDailyStatus";
import type { DuelState } from "@/game/duel";
import type { Minigame } from "@/game/types";
import type { LanguagePack } from "@/packs/types";

import { GameOverCoach } from "../coach/GameOverCoach";
import { DailyDone } from "../daily/DailyDone";
import { duelCoachGame } from "./duelCoachGame";
import { GameOverPanel } from "./GameOverPanel";

/** A solo duel's game over: the panel with Stik's coach row, or a daily challenge's DAILY DONE. */
export function DuelGameOver({
  state,
  pack,
  minigame,
  signedIn,
  daily,
  dailyLoad,
  onStart,
  onMenu,
  onOpenSignIn,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigame: Minigame;
  signedIn: boolean;
  /** Whether this duel is the daily challenge. */
  daily: boolean;
  dailyLoad: DailyLoad | undefined;
  onStart: () => void;
  onMenu: () => void;
  onOpenSignIn?: () => void;
}) {
  // A daily challenge always ends on DAILY DONE, drawn without Stik's row (round 45, DdADoneDesk).
  if (daily) {
    return (
      <DailyDone
        state={state}
        pack={pack}
        minigame={minigame}
        load={dailyLoad}
        onBack={onMenu}
      />
    );
  }

  return (
    <GameOverPanel
      state={state}
      pack={pack}
      onStart={onStart}
      coach={
        <GameOverCoach
          game={duelCoachGame(state)}
          pack={pack}
          signedIn={signedIn}
          daily={null}
          onOpenSignIn={onOpenSignIn}
        />
      }
    />
  );
}
