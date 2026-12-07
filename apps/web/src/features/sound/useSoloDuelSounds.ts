import { soloResult } from "@fluency-arcade/core/features/sound/duelSounds";
import type { DuelState } from "@fluency-arcade/core/game/duel";

import { useDuelSounds } from "@/features/sound/useDuelSounds";

/** A solo duel's sounds; only versus has a lockout. */
export function useSoloDuelSounds(state: DuelState, fuseLit: number) {
  useDuelSounds({
    versus: false,
    phase: state.phase,
    count: state.count,
    fxKey: state.fxKey,
    outcome: state.outcome,
    fuseLit,
    lockedOut: false,
    result: soloResult(state),
  });
}
