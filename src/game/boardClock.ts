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
export function clockFor(clock: BoardClock | null, boardId: string, now: number, totalMs: number): BoardClock {
  return clock?.boardId === boardId ? clock : { boardId, deadline: now + totalMs };
}

/** Whether the next round is on the board the last one was, so its fuse carries on instead of refilling. */
export const sameBoard = (current: { board?: { id: string } }, next: { board?: { id: string } }): boolean =>
  current.board != null && current.board.id === next.board?.id;
