/**
 * The Versus rating (#398): how a rated match (one in a room FIND OPPONENT
 * made) moves each account's Elo rating in the room's pack. Pure, so the
 * server and the tests share it.
 */
import { VERSUS_RATING } from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import { eloAfter } from "@fluency-arcade/core/lib/elo";

/** An account's rating in a pack and how many rated matches made it. */
export interface Standing {
  rating: number;
  matches: number;
}

const START: Standing = { rating: VERSUS_RATING.start, matches: 0 };

/** K for an account with `matches` rated matches in the pack so far. */
const kFor = (matches: number) =>
  matches < VERSUS_RATING.newMatches
    ? VERSUS_RATING.newK
    : VERSUS_RATING.settledK;

/**
 * Each account's new standing after a recorded match (`winner` null for a
 * Typing race tie), from `before`, the standings before it (an account
 * missing there is at the start). A seat whose account was deleted moves
 * nothing and counts as the start rating; a match one account played
 * against itself is not rated.
 */
export function ratingsAfter(
  match: {
    p1UserId: string | null;
    p2UserId: string | null;
    winner: Seat | null;
  },
  before: ReadonlyMap<string, Standing>,
): (Standing & { userId: string })[] {
  if (match.p1UserId === match.p2UserId) {
    return [];
  }

  const standing = (userId: string | null) =>
    (userId == null ? undefined : before.get(userId)) ?? START;
  const seats = [
    { seat: "p1", userId: match.p1UserId, rival: match.p2UserId },
    { seat: "p2", userId: match.p2UserId, rival: match.p1UserId },
  ] as const;

  return seats.flatMap(({ seat, userId, rival }) => {
    if (userId == null) {
      return [];
    }

    const mine = standing(userId);
    const score = match.winner == null ? 0.5 : match.winner === seat ? 1 : 0;

    return [
      {
        userId,
        rating: eloAfter(
          mine.rating,
          standing(rival).rating,
          score,
          kFor(mine.matches),
        ),
        matches: mine.matches + 1,
      },
    ];
  });
}
