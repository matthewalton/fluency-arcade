import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import { type BotId, RULES } from "@/config/game";
import { useDuelSounds } from "@/features/sound/useDuelSounds";
import type { DuelAction, DuelState } from "@/game/duel";
import { duelReducer, initialDuel } from "@/game/duel";
import type { RoundVersusMinigameId } from "@/game/minigames/shared/ids";
import type { Direction, Round, Side } from "@/game/types";
import { useRoundClock } from "@/game/useRoundClock";
import type { DuelRecord } from "@/server/history";

import type { SeatRound } from "../versus/versusRoundLog";
import { roundFuseMs } from "../versus/versusRounds";
import { botRecord, botRounds, heartsResult } from "./botHistory";
import { useBotHistory } from "./useBotHistory";

/** How often the bot's play catches up with its plan. */
const FRAME_MS = 50;

type Resolve = Omit<Extract<DuelAction, { type: "resolve" }>, "type" | "at">;

/**
 * A bot match dealt in rounds (ADR 0021): versus rules through the duel
 * reducer's versus flag (ADR 0002, 0012), with the bot in place of the
 * server. The shared round clock runs the countdown, the fuse (a Matching
 * pairs board's one fuse) and the pause after each outcome; `roundAt` deals
 * round `n`, `onDeal` lets the bot plan its play for it, and `frame` plays
 * that plan while the round is open. Only the player's word history leaves
 * the browser: the rows `logRounds` is given, sent at game over or leaving.
 */
export function useBotVersus({
  bot,
  packId,
  game,
  direction,
  roundAt,
  onDeal,
  frame,
  onTimeout,
  timeoutLoser,
}: {
  bot: BotId;
  packId: string;
  game: RoundVersusMinigameId;
  direction: Direction;
  roundAt: (n: number) => Round;
  onDeal: (round: Round, n: number, at: number, fuseMs: number) => void;
  /** Plays the bot's plan up to `now` (performance.now), every frame while a round is open. */
  frame: (now: number) => void;
  /** The open round's fuse ran out. */
  onTimeout: () => void;
  timeoutLoser?: () => Side | null;
}) {
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(roundAt(0), { versus: true }),
  );
  // Rounds dealt this match.
  const dealtCount = useRef(0);
  // The player's rows of the round log so far, as word history keeps them.
  const logged = useRef<DuelRecord["rounds"]>([]);

  /** Deals round `n` of the match at the fuse its hearts broken give. */
  const deal = (type: "start" | "next", n: number) => {
    const round = roundAt(n);
    const fuseMs = roundFuseMs(
      game,
      2 * RULES.startHearts - state.hearts.you - state.hearts.rival,
    );
    const at = performance.now();

    dispatch({ type, round, at, fuseMs });
    dealtCount.current = n + 1;
    onDeal(round, n, at, fuseMs);
  };

  const fuseLit = useRoundClock({
    state,
    dispatch,
    begin: () => deal("start", 0),
    advance: () => deal("next", dealtCount.current),
    timeoutLoser: () => {
      onTimeout();

      return timeoutLoser ? timeoutLoser() : null;
    },
  });

  /** Adds the open round's rows of the round log, as of now (performance.now), to the player's word history. */
  const logRounds = (rowsAt: (at: number) => readonly SeatRound[]) => {
    logged.current = [
      ...logged.current,
      ...botRounds(
        rowsAt(performance.now()),
        state.rounds.length + 1,
        state.startedAt,
      ),
    ];
  };

  useBotHistory(
    state.phase === "gameOver",
    bot,
    heartsResult(state.hearts),
    (id, endedAt) =>
      botRecord(
        id,
        { packId, minigameId: game, direction },
        logged.current,
        dealtCount.current,
        state.startedAt,
        endedAt,
      ),
  );

  // A bot game has no ready screen: it opens on the countdown.
  useEffect(() => {
    dispatch({ type: "countdown" });
  }, []);

  const onFrame = useEffectEvent(frame);

  useEffect(() => {
    if (state.phase !== "playing") {
      return;
    }

    const id = window.setInterval(() => onFrame(performance.now()), FRAME_MS);

    return () => window.clearInterval(id);
  }, [state.phase, state.round]);

  /** Ends the open round with this outcome. */
  const resolve = (action: Resolve) =>
    dispatch({ type: "resolve", ...action, at: performance.now() });

  /** Listening: the word has been said once, so the round's fuse starts. */
  const onSpoken = () => dispatch({ type: "spoken" });

  return { state, fuseLit, resolve, onSpoken, logRounds };
}

/** A bot match's sounds: versus's, the win or loss by whose hearts ran out. */
export function useBotSounds(
  state: DuelState,
  fuseLit: number,
  lockedOut: boolean,
) {
  useDuelSounds({
    versus: true,
    phase: state.phase,
    count: state.count,
    fxKey: state.fxKey,
    outcome: state.outcome,
    fuseLit,
    lockedOut,
    result:
      state.phase === "gameOver"
        ? state.hearts.rival === 0
          ? "win"
          : "lose"
        : null,
  });
}
