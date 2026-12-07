/**
 * Arena's rules (#418): plain functions over ratings and rows, so they can be
 * tested with `node --test`. The server referee reads the rows; these decide.
 */
import {
  ARENA,
  boardFuseMs,
  fuseForStage,
  RULES,
} from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import type { ArenaMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Reason } from "@fluency-arcade/core/game/types";
import { eloAfter } from "@fluency-arcade/core/lib/elo";

/** An Arena rating after one match against a rival rated `rival`, for an account that has played `played` Arena matches in the pack before. */
export function arenaRatingAfter(
  rating: number,
  rival: number,
  won: boolean,
  played: number,
): number {
  const k = played < ARENA.newMatches ? ARENA.newK : ARENA.settledK;

  return eloAfter(rating, rival, won ? 1 : 0, k);
}

/** How far apart FIND OPPONENT pairs ratings after searching for `waitedMs`. */
export const searchWindow = (waitedMs: number): number =>
  ARENA.windowStart +
  ARENA.windowStep * Math.floor(Math.max(0, waitedMs) / ARENA.windowStepMs);

interface Searcher {
  rating: number;
  /** When the player pressed FIND OPPONENT. */
  since: Date;
}

/**
 * The waiting player FIND OPPONENT pairs `me` with: the nearest in rating
 * within the wider of the two players' windows (both have been waiting),
 * the longest waiting on a tie. Null when nobody is near enough yet.
 */
export function nearestRival<W extends Searcher>(
  me: Searcher,
  waiting: readonly W[],
  now: Date,
): W | null {
  const windowOf = (s: Searcher) =>
    searchWindow(now.getTime() - s.since.getTime());
  const gap = (w: W) => Math.abs(w.rating - me.rating);

  return (
    waiting
      .filter((w) => gap(w) <= Math.max(windowOf(me), windowOf(w)))
      .toSorted(
        (a, b) => gap(a) - gap(b) || a.since.getTime() - b.since.getTime(),
      )
      .at(0) ?? null
  );
}

/** Each player's hearts left, from their challenges' outcomes (null while open). */
export function arenaHearts(
  rounds: readonly { seat: Seat; outcome: Reason | null }[],
): Record<Seat, number> {
  const hearts = { p1: RULES.startHearts, p2: RULES.startHearts };

  for (const r of rounds) {
    if (r.outcome != null && r.outcome !== "correct") {
      hearts[r.seat] -= 1;
    }
  }

  return hearts;
}

/**
 * The player who has lost the match: the first out of hearts, null while
 * both have some. One request can end both players' last challenges, so the
 * hearts break in the order they broke: a miss when it was answered, an
 * expired fuse at its deadline.
 */
export function arenaLoser(
  rounds: readonly {
    seat: Seat;
    outcome: Reason | null;
    deadline: Date;
    resolvedAt: Date | null;
  }[],
): Seat | null {
  const hearts = { p1: RULES.startHearts, p2: RULES.startHearts };
  const breaks = rounds
    .filter((r) => r.outcome != null && r.outcome !== "correct")
    .map((r) => ({
      seat: r.seat,
      at: (r.outcome === "timeout"
        ? r.deadline
        : (r.resolvedAt ?? r.deadline)
      ).getTime(),
    }))
    .toSorted((a, b) => a.at - b.at);

  for (const { seat } of breaks) {
    hearts[seat] -= 1;

    if (hearts[seat] <= 0) {
      return seat;
    }
  }

  return null;
}

/**
 * A challenge's fuse: its format's solo fuse, one solo step shorter for every
 * heart either player has lost, so matches end. A matching board has one fuse
 * for its pairs, as solo's. (Listening's deadline also gives its first
 * saying time: `roundDeadline`.) A Rush that landed on the challenge leaves
 * `ARENA.rushFuse` of it (#515).
 */
export function arenaFuseMs(
  format: ArenaMinigameId,
  heartsLost: number,
  rushed: boolean,
): number {
  const full = arenaFullFuseMs(format, heartsLost);

  return rushed ? Math.round(full * ARENA.rushFuse) : full;
}

function arenaFullFuseMs(format: ArenaMinigameId, heartsLost: number): number {
  const fuse = fuseForStage(format, heartsLost + 1);

  switch (format) {
    case "matching-pairs":
      return boardFuseMs(fuse, ARENA.boardPairs);
    case "listening":
    case "word-strike":
    case "gap-guard":
    case "multiple-choice":
    case "sentence-building":
      return fuse;

    default: {
      const unhandled: never = format;

      throw new Error(`Unknown Arena format ${String(unhandled)}`);
    }
  }
}
