/**
 * Challenge ratings (ADR 0024): how hard a challenge (an item asked one way)
 * is in its language pack, as an Elo rating. Plain functions, so they can be
 * tested with `node --test`; the stored rating's step is the same sum in SQL
 * (`rateChallenges` in `server/challengeRatings.ts`).
 */
import { CHALLENGE_RATING } from "../../config/game.ts";
import type { Reason } from "../../game/types.ts";

const C = CHALLENGE_RATING;

/** The easiest and hardest tier among a pack's items. */
export interface TierRange {
  easiest: number;
  hardest: number;
}

export const tierRange = (items: readonly { tier: number }[]): TierRange => ({
  easiest: Math.min(...items.map((i) => i.tier)),
  hardest: Math.max(...items.map((i) => i.tier)),
});

/** A challenge's rating before its first answer: its item's tier, spread evenly over the pack's tiers. */
export function seedRating(tier: number, range: TierRange): number {
  const span = range.hardest - range.easiest;

  // A pack of one tier seeds every challenge in the middle.
  if (span === 0) {
    return (C.seedEasiest + C.seedHardest) / 2;
  }

  return Math.round(
    C.seedEasiest +
      ((C.seedHardest - C.seedEasiest) * (tier - range.easiest)) / span,
  );
}

/** How far one answer moves a challenge that has had `answers` before it: far while new, little once settled. */
export function kFactor(answers: number): number {
  if (answers < C.newAnswers) {
    return C.newK;
  }

  return answers < C.settlingAnswers ? C.settlingK : C.settledK;
}

/** A challenge's Elo result: it wins on a miss (wrong or too slow) and loses to a right answer. */
export const challengeScore = (outcome: Reason): 0 | 1 =>
  outcome === "correct" ? 0 : 1;

/** A challenge's rating after one answer by a player rated `player`, clamped to 400 to 2400. */
export function ratingAfter(
  challenge: { rating: number; answers: number },
  player: number,
  outcome: Reason,
): number {
  const expected = 1 / (1 + 10 ** ((player - challenge.rating) / 400));
  const next = Math.round(
    challenge.rating +
      kFactor(challenge.answers) * (challengeScore(outcome) - expected),
  );

  return Math.min(C.max, Math.max(C.min, next));
}
