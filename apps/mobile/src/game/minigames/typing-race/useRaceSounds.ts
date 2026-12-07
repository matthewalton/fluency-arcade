import type { RaceState } from "@fluency-arcade/core/game/minigames/typing-race/race";

import { useDuelSounds } from "@/features/sound/useDuelSounds";

/** A Typing race run's sounds, as on the web: the countdown, the time bar's last ticks and game over. */
export function useRaceSounds(state: RaceState, timeBarLit: number) {
  const { phase } = state;

  useDuelSounds({
    versus: false,
    phase,
    count: state.count,
    fxKey: 0,
    outcome: null,
    fuseLit: timeBarLit,
    lockedOut: false,
    result: phase === "gameOver" ? (state.newBest ? "win" : "lose") : null,
  });
}
