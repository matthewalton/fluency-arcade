import { ARENA_ID } from "@fluency-arcade/core/config/game";
import {
  type Breakdown,
  type BreakdownRow,
  breakdownRows,
  type GameAnswerRow,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { and, eq, exists, ne, or, sql } from "drizzle-orm";

import { getDb } from "@/server/db";
import { arenaMatch, arenaRound, duel, roundResult } from "@/server/schema";

import "server-only";

/**
 * An account's round log in one pack outside Typing race, each round with
 * the minigame it was played in: its duel's, or for an Arena duel (which
 * mixes every format) the minigame of the challenge it answered, found by
 * the player's seat, the challenge's number and when it was decided.
 */
function readGameRows(
  userId: string,
  packId: string,
): Promise<GameAnswerRow[]> {
  const db = getDb();

  return db
    .select({
      itemId: roundResult.itemId,
      promptKind: roundResult.promptKind,
      outcome: roundResult.outcome,
      answerMs: roundResult.answerMs,
      at: roundResult.at,
      game: sql<string>`coalesce(${arenaRound.minigame}, ${duel.minigameId})`,
    })
    .from(roundResult)
    .innerJoin(duel, eq(duel.id, roundResult.duelId))
    .leftJoin(
      arenaRound,
      and(
        eq(duel.minigameId, ARENA_ID),
        eq(arenaRound.n, roundResult.stage),
        eq(arenaRound.resolvedAt, roundResult.at),
        eq(arenaRound.promptKind, roundResult.promptKind),
        exists(
          db
            .select({ id: arenaMatch.id })
            .from(arenaMatch)
            .where(
              and(
                eq(arenaMatch.id, arenaRound.matchId),
                or(
                  and(
                    eq(arenaRound.seat, "p1"),
                    eq(arenaMatch.p1UserId, userId),
                  ),
                  and(
                    eq(arenaRound.seat, "p2"),
                    eq(arenaMatch.p2UserId, userId),
                  ),
                ),
              ),
            ),
        ),
      ),
    )
    .where(
      and(
        eq(roundResult.userId, userId),
        eq(roundResult.packId, packId),
        ne(roundResult.promptKind, "typing"),
      ),
    );
}

/**
 * The Progress page's breakdown table for an account in one pack (#605),
 * worked out on read from its round log as the charts are (`readProgress`):
 * rounds of items the pack doesn't know are left out, and an item's
 * difficulty is its tier. The caller has read the session and checked the pack.
 */
export async function readBreakdown(
  userId: string,
  packId: string,
  window: ProgressWindow,
  by: Breakdown,
): Promise<BreakdownRow[]> {
  const [pack, all] = await Promise.all([
    loadPack(packId),
    readGameRows(userId, packId),
  ]);
  const tiers = new Map(
    [...pack.words, ...pack.grammar].map((i) => [i.id, i.tier]),
  );

  return breakdownRows(
    by,
    all.filter((r) => tiers.has(r.itemId)),
    (id) => tiers.get(id),
    window,
    new Date(),
  );
}
