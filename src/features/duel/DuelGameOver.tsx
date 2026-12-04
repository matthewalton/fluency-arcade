import type { DailyLoad } from "@/features/daily/useDailyStatus";
import { type DuelState, isDailyDone } from "@/game/duel";
import type { LanguagePack } from "@/packs/types";

import { GameOverCoach } from "../coach/GameOverCoach";
import { DailyResult } from "../daily/DailyResult";
import { GameOverPanel } from "./GameOverPanel";

/** A solo duel's game over: the panel, the daily challenge's result when it is one, and Stik's coach row. */
export function DuelGameOver({
  state,
  pack,
  settled,
  signedIn,
  daily,
  dailyLoad,
  onStart,
  onMenu,
  onOpenSignIn,
}: {
  state: DuelState;
  pack: LanguagePack;
  settled: boolean;
  signedIn: boolean;
  /** Whether this duel is the daily challenge. */
  daily: boolean;
  dailyLoad: DailyLoad | undefined;
  onStart: () => void;
  onMenu: () => void;
  onOpenSignIn?: () => void;
}) {
  return (
    <GameOverPanel
      state={state}
      pack={pack}
      onStart={onStart}
      onBack={onMenu}
      daily={
        daily ? (
          <DailyResult
            status={dailyLoad?.status ?? null}
            asked={isDailyDone(state)}
          />
        ) : null
      }
      coach={
        <GameOverCoach
          game={{
            startedAt: state.startedAt,
            rounds: state.rounds.map((r) => ({
              itemId: r.round.itemId,
              right: r.reason === "correct",
            })),
            newBest: state.newBest,
            dailyDone: isDailyDone(state) ? (state.dailyTotal ?? 0) : null,
          }}
          pack={pack}
          settled={settled}
          signedIn={signedIn}
          daily={daily ? dailyLoad : null}
          onOpenSignIn={onOpenSignIn}
        />
      }
    />
  );
}
