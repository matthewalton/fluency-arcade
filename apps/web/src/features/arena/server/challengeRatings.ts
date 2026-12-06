import { CHALLENGE_RATING } from "@fluency-arcade/core/config/game";
import type { PromptKind, Reason } from "@fluency-arcade/core/game/types";
import {
  askableGaps,
  askableWords,
  itemTier,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { eq, type SQL, sql } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { challengeRating } from "../../../server/schema";
import {
  type ChallengeRating,
  challengeScore,
  packChallenges,
  ratingAfter,
  seedRating,
  type TierRange,
  tierRange,
} from "../challengeRating";

import "server-only";

const C = CHALLENGE_RATING;
const num = (n: number) => sql.raw(String(n));

/** The pack's tiers, retired items included, so a seed never moves when content is retired. */
const tiersOf = (pack: LanguagePack): TierRange =>
  tierRange([...pack.words, ...pack.grammar]);

/** `kFactor` in SQL, on the stored answers. */
const kSql = sql`case when ${challengeRating.answers} < ${num(C.newAnswers)} then ${num(C.newK)}
  when ${challengeRating.answers} < ${num(C.settlingAnswers)} then ${num(C.settlingK)} else ${num(C.settledK)} end`;

/** `ratingAfter` in SQL, on the stored rating (floor of x + 0.5 is `Math.round`). */
function ratingAfterSql(player: number, outcome: Reason): SQL {
  const r = challengeRating.rating;
  const expected = sql`1 / (1 + power(10, (${num(player)} - ${r}) / 400.0))`;

  return sql`greatest(${num(C.min)}, least(${num(C.max)},
    floor(${r} + ${kSql} * (${num(challengeScore(outcome))} - ${expected}) + 0.5)))::integer`;
}

/**
 * The challenge ratings write for rounds going into word history: one Elo
 * step per round, in order, each one statement for a batch so it lands in
 * the same transaction as the round log. A challenge with no row starts
 * from its seed. The player's side is 1200 until Arena ratings exist (#418).
 */
export function rateChallenges(
  pack: LanguagePack,
  rounds: readonly {
    itemId: string;
    promptKind: PromptKind;
    outcome: Reason;
  }[],
) {
  const tiers = tiersOf(pack);

  return rounds.map((r) => {
    const seed = seedRating(itemTier(pack, r.itemId), tiers);

    return getDb()
      .insert(challengeRating)
      .values({
        packId: pack.meta.id,
        itemId: r.itemId,
        promptKind: r.promptKind,
        rating: ratingAfter({ rating: seed, answers: 0 }, C.player, r.outcome),
        answers: 1,
      })
      .onConflictDoUpdate({
        target: [
          challengeRating.packId,
          challengeRating.itemId,
          challengeRating.promptKind,
        ],
        set: {
          rating: ratingAfterSql(C.player, r.outcome),
          answers: sql`${challengeRating.answers} + 1`,
          updatedAt: sql`now()`,
        },
      });
  });
}

/**
 * Every askable challenge of a pack with its rating: stored, or its seed
 * when nobody has answered it yet. For Arena's deal (#418).
 *
 * @public Nothing calls it until Arena's deal (#418); the tag keeps knip
 * from reporting it until then.
 */
export async function challengeRatings(
  packId: string,
): Promise<ChallengeRating[]> {
  const pack = await loadPack(packId);
  const stored = await getDb()
    .select({
      itemId: challengeRating.itemId,
      promptKind: challengeRating.promptKind,
      rating: challengeRating.rating,
      answers: challengeRating.answers,
    })
    .from(challengeRating)
    .where(eq(challengeRating.packId, packId));
  const tiers = tiersOf(pack);

  return packChallenges(
    {
      words: askableWords(pack).map((w) => w.id),
      gapTests: askableGaps(pack).map((g) => g.tests),
    },
    (itemId) => seedRating(itemTier(pack, itemId), tiers),
    stored,
  );
}
