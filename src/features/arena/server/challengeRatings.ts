import { eq, type SQL, sql } from "drizzle-orm";

import { CHALLENGE_RATING } from "@/config/game";
import { askableGaps, askableWords, itemTier, loadPack } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import type { PromptKind, Reason } from "../../../game/types";
import { getDb } from "../../../server/db";
import { challengeRating } from "../../../server/schema";
import {
  challengeScore,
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

/** The prompt kinds a word is asked in, and those of an item a gap sentence tests (as `namesPrompt`). */
const WORD_KINDS = [
  "toTarget",
  "toBase",
  "matchToTarget",
  "matchToBase",
  "typing",
] as const satisfies readonly PromptKind[];
const GAP_KINDS = ["gap", "typing"] as const satisfies readonly PromptKind[];

interface ChallengeRating {
  itemId: string;
  promptKind: PromptKind;
  rating: number;
  /** Rounds counted; 0 for a challenge still on its seed. */
  answers: number;
}

/**
 * Every askable challenge of a pack with its rating: stored, or its seed
 * when nobody has answered it yet. For Arena's deal (#418).
 *
 * @public
 */
export async function challengeRatings(
  packId: string,
): Promise<ChallengeRating[]> {
  const pack = await loadPack(packId);
  const rows = await getDb()
    .select({
      itemId: challengeRating.itemId,
      promptKind: challengeRating.promptKind,
      rating: challengeRating.rating,
      answers: challengeRating.answers,
    })
    .from(challengeRating)
    .where(eq(challengeRating.packId, packId));
  const stored = new Map(rows.map((r) => [`${r.itemId}:${r.promptKind}`, r]));
  const challenges = new Map<
    string,
    { itemId: string; promptKind: PromptKind }
  >();
  const add = (itemId: string, kinds: readonly PromptKind[]) => {
    for (const promptKind of kinds) {
      challenges.set(`${itemId}:${promptKind}`, { itemId, promptKind });
    }
  };

  for (const w of askableWords(pack)) {
    add(w.id, WORD_KINDS);
  }

  for (const g of askableGaps(pack)) {
    add(g.tests, GAP_KINDS);
  }

  const tiers = tiersOf(pack);

  return [...challenges].map(
    ([key, c]) =>
      stored.get(key) ?? {
        ...c,
        rating: seedRating(itemTier(pack, c.itemId), tiers),
        answers: 0,
      },
  );
}
