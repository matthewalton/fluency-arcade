import type {
  RoomSnapshot,
  Seat,
} from "@fluency-arcade/core/features/versus/versus";

import { useDuelSounds } from "@/features/sound/useDuelSounds";
import { useVersusDuel } from "@/features/versus/useVersusDuel";
import type { useVersusRoom } from "@/features/versus/useVersusRoom";

/** The room's server calls the duel makes. */
export type DuelCalls = Pick<
  ReturnType<typeof useVersusRoom>,
  "now" | "submit" | "nudge" | "rematch" | "changeSettings" | "leave"
>;

/** The versus duel controller plus what the HUD, the band and the sounds read from it. */
export function useVersusRace(
  snapshot: RoomSnapshot,
  seat: Seat,
  room: Pick<DuelCalls, "now" | "submit" | "nudge">,
) {
  const duel = useVersusDuel({
    snapshot,
    seat,
    now: room.now,
    submit: room.submit,
    nudge: room.nudge,
  });
  const { state, current, locked, board } = duel;
  // Out of the round: this player's wrong answer (on a board, wrong pair) has reached the server.
  const lockedOut =
    (locked && current != null && current.answered.includes(seat)) ||
    board.pips > 0;
  // A shared Matching pairs board: each player's pairs, for the HUD and the band (game over has its own summary).
  const pairs =
    current?.board && state.phase !== "gameOver"
      ? { you: board.mine.length / 2, rival: board.theirs.length / 2 }
      : undefined;

  useDuelSounds({
    versus: true,
    phase: state.phase,
    count: state.count,
    fxKey: state.fxKey,
    outcome: state.outcome,
    fuseLit: duel.fuseLit,
    lockedOut,
    result:
      state.phase === "gameOver"
        ? snapshot.winner === seat
          ? "win"
          : "lose"
        : null,
  });

  return { ...duel, lockedOut, pairs };
}
