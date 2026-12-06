import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import type { DailyLoad } from "@/features/daily/useDailyStatus";

import { GameOverCoach } from "../coach/GameOverCoach";
import { DailyDone } from "../daily/DailyDone";
import { duelCoachGame } from "./duelCoachGame";
import { GameOverPanel } from "./GameOverPanel";

/** A solo duel's game over: the panel with Stik's coach row, or a daily challenge's DAILY DONE. */
export function DuelGameOver({
  state,
  pack,
  signedIn,
  daily,
  dailyLoad,
  onStart,
  onMenu,
  onOpenSignIn,
}: {
  state: DuelState;
  pack: LanguagePack;
  signedIn: boolean;
  /** Whether this duel is the daily challenge. */
  daily: boolean;
  dailyLoad: DailyLoad | undefined;
  onStart: () => void;
  onMenu: () => void;
  onOpenSignIn?: () => void;
}) {
  // A daily challenge always ends on DAILY DONE, drawn without Stik's row (round 46, R46BDesk).
  if (daily) {
    return <DailyDone state={state} load={dailyLoad} onBack={onMenu} />;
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
