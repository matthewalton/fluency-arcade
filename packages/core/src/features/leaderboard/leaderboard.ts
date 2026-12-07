/**
 * The Gauntlet leaderboards' rules: ranks with ties, and the viewer's own
 * row. Pure, so the server, the mobile app and `node --test` share them.
 */
import { GAUNTLET_MODES } from "../../config/game.ts";
import type { GauntletMode } from "../gauntlet/gauntlet.ts";

/** One account's best run on a board: its username and rounds survived. */
type BestRun = { username: string; rounds: number };

/** One row of a board's top 10. */
export type BoardEntry = BestRun & { rank: number };

/**
 * Ranks for best runs listed best first, ties in the order they were reached:
 * tied runs share the first one's rank, and the ranks they fill are skipped
 * (9, 9, 8 ranks 1, 1, 3).
 */
export function rankBoard(runs: readonly BestRun[]): BoardEntry[] {
  return runs.map((run) => ({
    ...run,
    rank: runs.findIndex((r) => r.rounds === run.rounds) + 1,
  }));
}

/**
 * An account's best run on a board as the server reads it: rounds survived,
 * and how many accounts have a better best run (a tie isn't ahead).
 */
export type Place = { rounds: number; ahead: number };

/** The row pinned under a board's top 10. */
export type YourRow =
  /** A guest: their runs aren't saved, so a sign-in prompt instead. */
  | { kind: "signIn" }
  /** An account with no run on this board yet. */
  | { kind: "start"; username: string }
  | { kind: "ranked"; rank: number; username: string; rounds: number };

/** The viewer's own row: `username` null for a guest, `place` null with no run on the board. */
export function yourRow(username: string | null, place: Place | null): YourRow {
  if (username === null) {
    return { kind: "signIn" };
  }

  if (!place) {
    return { kind: "start", username };
  }

  return {
    kind: "ranked",
    rank: place.ahead + 1,
    username,
    rounds: place.rounds,
  };
}

/** Whether a top-10 row is the viewer's own, highlighted in the list. */
export function isYou(entry: BoardEntry, you: YourRow): boolean {
  return you.kind === "ranked" && entry.username === you.username;
}

/** The two boards per mode: runs since Monday 00:00 UTC, and every run. */
export const PERIODS = ["week", "all"] as const;

export type Period = (typeof PERIODS)[number];

/** One board as the screen shows it: the top 10 and the viewer's own row. */
export type Board = { top: BoardEntry[]; you: YourRow };

/** Every board of a pack, by mode and period. */
export type Leaderboards = {
  boards: Record<GauntletMode, Record<Period, Board>>;
  /** The server's clock (ms) as it read them: THIS WEEK's countdown. */
  now: number;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

const isEntry = (value: unknown): value is BoardEntry =>
  isRecord(value) &&
  typeof value.username === "string" &&
  typeof value.rounds === "number" &&
  typeof value.rank === "number";

function isYourRow(value: unknown): value is YourRow {
  if (!isRecord(value)) {
    return false;
  }

  switch (value.kind) {
    case "signIn":
      return true;
    case "start":
      return typeof value.username === "string";
    case "ranked":
      return (
        typeof value.username === "string" &&
        typeof value.rank === "number" &&
        typeof value.rounds === "number"
      );
    default:
      return false;
  }
}

const isBoard = (value: unknown): value is Board =>
  isRecord(value) &&
  Array.isArray(value.top) &&
  value.top.every(isEntry) &&
  isYourRow(value.you);

/** Whether a value read from the server is a pack's leaderboards: both periods of both modes, and the server's clock. */
export function isLeaderboards(value: unknown): value is Leaderboards {
  if (!isRecord(value) || typeof value.now !== "number") {
    return false;
  }

  const { boards } = value;

  return (
    isRecord(boards) &&
    GAUNTLET_MODES.every((mode) => {
      const periods = boards[mode];

      return isRecord(periods) && PERIODS.every((p) => isBoard(periods[p]));
    })
  );
}
