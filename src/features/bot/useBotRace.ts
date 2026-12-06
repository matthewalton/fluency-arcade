import { useState } from "react";

import { BOTS, COUNTDOWN_MS, RACE } from "@/config/game";
import { useDuelSounds } from "@/features/sound/useDuelSounds";
import { raceScore } from "@/game/minigames/typing-race/race";
import { raceRecord } from "@/game/minigames/typing-race/raceRounds";
import { useRaceClock } from "@/game/minigames/typing-race/useRaceClock";
import { seededRandom } from "@/lib/random";
import type { LanguagePack } from "@/packs/types";

import { racePiecesOf, raceWinner } from "../versus/versusRace";
import { BOT_SEAT } from "./botBoard";
import type { BotExpression } from "./botExpression";
import type { BotMatch, BotSetup } from "./botGame";
import type { BotResult } from "./botHistory";
import { botRaceAt, planBotRace } from "./botRace";
import { useBotHistory } from "./useBotHistory";

/** A finished race's result as the versus record keeps it (#451). */
const RESULTS = {
  win: "won",
  lose: "lost",
  draw: "drawn",
} as const satisfies Record<string, BotResult>;

/**
 * A bot match in Typing race, by versus rules: one 60-second race on one
 * text, more words right wins and a tie is a draw. The race clock
 * (`useRaceClock`) runs the player's typing on this browser's clock; the bot's words go through the same text at its
 * profile's pace, mistyped ones not counting. Only the player's word
 * history leaves the browser: each word they finished, as solo counts it.
 */
export function useBotRace(
  pack: LanguagePack,
  setup: BotSetup,
  match: BotMatch,
) {
  const [pieces] = useState(() => racePiecesOf(pack, match.draw[0]));
  const [plan] = useState(() =>
    planBotRace({
      bot: BOTS[setup.bot],
      words: pieces.flatMap((p) => p.words),
      random: seededRandom(match.seed),
    }),
  );
  const [botAt, setBotAt] = useState(() => botRaceAt(plan, 0));
  // The race starts once the countdown from now is over, by this browser's clock.
  const [startsAt] = useState(() => performance.now() + COUNTDOWN_MS);
  const { state, secondsLeft, lit, type, enter } = useRaceClock({
    now: () => performance.now(),
    startsAt,
    deadline: startsAt + RACE.runMs,
    pieces,
    over: false,
    // The bot's words as far as the race's clock has got.
    onFrame: (t) => {
      const next = botRaceAt(plan, Math.min(RACE.runMs, t - startsAt));

      if (
        next.progress.finished !== botAt.progress.finished ||
        next.wrong !== botAt.wrong
      ) {
        setBotAt(next);
      }
    },
  });
  const over = state.phase === "gameOver";

  const you = raceScore(state);
  // The player runs as PLAYER 1, the bot as PLAYER 2, so versus's rule picks the winner.
  const winner = over
    ? raceWinner({ p1: you, [BOT_SEAT]: botAt.progress })
    : null;
  /** The race's result once it is over: won, lost or a draw; null while it runs. */
  const result: "win" | "lose" | "draw" | null = !over
    ? null
    : winner == null
      ? "draw"
      : winner === BOT_SEAT
        ? "lose"
        : "win";

  // A bot game keeps no best score: its record carries none.
  useBotHistory(
    over,
    setup.bot,
    result == null ? null : RESULTS[result],
    (id, endedAt) => ({
      ...raceRecord(id, pack.meta.id, state, endedAt),
      mode: "bot",
      score: 0,
    }),
  );
  const face: BotExpression =
    result === "win"
      ? "out"
      : result === "lose"
        ? "pleased"
        : botAt.wrong != null && !over
          ? "annoyed"
          : "idle";

  useDuelSounds({
    versus: true,
    phase: state.phase,
    count: state.count,
    fxKey: 0,
    outcome: null,
    fuseLit: lit,
    lockedOut: false,
    // A draw ends with no jingle.
    result: result === "draw" ? null : result,
  });

  return {
    state,
    secondsLeft: over ? 0 : secondsLeft,
    lit,
    pieces,
    over,
    you,
    bot: botAt,
    result,
    face,
    type,
    enter,
  };
}
