/**
 * A Matching pairs board's one fuse. Its deadline is set when the board is
 * dealt and never moves, whatever the pairs on it do; only a new board gets a
 * fresh one. Plain functions, so `node --test` can check it.
 */
export interface BoardClock {
  boardId: string;
  /** Controller clock (ms) when the board's fuse runs out. */
  deadline: number;
}

/** The clock for this board: the one already running, or a fresh one started `now`. */
export function clockFor(
  clock: BoardClock | null,
  boardId: string,
  now: number,
  totalMs: number,
): BoardClock {
  return clock?.boardId === boardId
    ? clock
    : { boardId, deadline: now + totalMs };
}

/**
 * What tells one board's clock from the next: its id, and in a Gauntlet run
 * the round it was dealt in too. A run starts a Matching pairs draw per
 * difficulty, each numbering its boards from "1", so the id alone could hand
 * a new board an old deadline.
 */
export const boardClockId = (
  boardId: string,
  gauntletRound: number | null,
): string =>
  gauntletRound == null ? boardId : `${String(gauntletRound)}:${boardId}`;
