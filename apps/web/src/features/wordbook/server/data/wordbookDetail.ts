/**
 * The Wordbook's read for an opened row's details. Not a cached screen read like the
 * rest of `data/`: the word stats route (`/api/packs/[packId]/words/[itemId]/stats`)
 * serves it, and TanStack Query keeps it in the browser.
 */
import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { whereLines } from "@fluency-arcade/core/features/wordbook/whereLines";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import { rightRun } from "@fluency-arcade/core/features/wordbook/wordbookRun";
import { historyByGame } from "@fluency-arcade/core/features/wordbook/wordHistory";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { and, desc, eq } from "drizzle-orm";

import { wrongAnswers } from "@/features/study/wrongAnswers";

import { getDb } from "../../../../server/db";
import { duel, itemStat, roundResult } from "../../../../server/schema";
import { loadItemIds } from "./wordbookItems";
import { averageOf } from "./wordbookTotals";

import "server-only";

/**
 * One item's details from the account's round log, each round with its
 * duel's game and direction: its right answers in a row, average answer
 * time, wrong answers given, HISTORY and WHERE. The caller checks
 * the account, pack and item first.
 */
async function loadItemDetail(
  userId: string,
  packId: string,
  itemId: string,
): Promise<WordbookDetail> {
  // The round log and the item's average don't depend on each other.
  const [rounds, stats] = await Promise.all([
    getDb()
      .select({
        at: roundResult.at,
        minigame: duel.minigameId,
        direction: duel.direction,
        kind: roundResult.promptKind,
        outcome: roundResult.outcome,
        answerMs: roundResult.answerMs,
        given: roundResult.given,
      })
      .from(roundResult)
      .innerJoin(duel, eq(duel.id, roundResult.duelId))
      .where(
        and(
          eq(roundResult.userId, userId),
          eq(roundResult.packId, packId),
          eq(roundResult.itemId, itemId),
        ),
      )
      .orderBy(desc(roundResult.at), desc(roundResult.id))
      .limit(WORDBOOK.roundsRead),
    getDb()
      .select({ averageMs: averageOf(userId, packId, itemId) })
      .from(itemStat)
      .where(
        and(
          eq(itemStat.userId, userId),
          eq(itemStat.packId, packId),
          eq(itemStat.itemId, itemId),
        ),
      )
      .limit(1),
  ]);

  return {
    rightInARow: rightRun(rounds.map((r) => r.outcome)),
    averageMs: stats.at(0)?.averageMs ?? null,
    wrongAnswers: wrongAnswers(rounds, WORDBOOK.wrongAnswersShown),
    history: historyByGame(rounds),
    where: whereLines(rounds),
  };
}

/**
 * One item's details from the account's round log. Null for an unknown pack
 * or an item that isn't in the pack; the caller has read the session.
 */
export async function loadWordbookItem(
  userId: string,
  packId: unknown,
  itemId: unknown,
): Promise<WordbookDetail | null> {
  if (
    !isPackId(packId) ||
    typeof itemId !== "string" ||
    !(await loadItemIds(packId)).has(itemId)
  ) {
    return null;
  }

  return loadItemDetail(userId, packId, itemId);
}
