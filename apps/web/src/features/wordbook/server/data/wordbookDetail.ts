/**
 * The Wordbook's read for an opened row's details. Not a cached screen read like the
 * rest of `data/`: the word stats route (`/api/packs/[packId]/words/[itemId]/stats`)
 * serves it, and TanStack Query keeps it in the browser.
 */
import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { gameRows } from "@fluency-arcade/core/features/wordbook/gameRows";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import { itemRecall } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { rightRun } from "@fluency-arcade/core/features/wordbook/wordbookRun";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { and, desc, eq } from "drizzle-orm";

import { wrongAnswers } from "@/features/study/wrongAnswers";

import { getDb } from "../../../../server/db";
import { duel, itemStat, roundResult } from "../../../../server/schema";
import { loadItemIds } from "./wordbookItems";
import { averageOf, firstSeenAt, misses, right } from "./wordbookTotals";

import "server-only";

/**
 * One item's details from the account's round log, each round with its
 * duel's game and direction, and its item stats: its STREAK, recall chance,
 * all-time counts, first answer and BY GAME rows, with the average answer
 * time and wrong answers the mobile app still shows (#601). Null for an item
 * never answered. The caller checks the account, pack and item first.
 */
async function loadItemDetail(
  userId: string,
  packId: string,
  itemId: string,
): Promise<WordbookDetail | null> {
  // The round log and the item's totals don't depend on each other.
  const [rounds, totals] = await Promise.all([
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
      .select({
        averageMs: averageOf(userId, packId, itemId),
        right,
        misses,
        firstSeenAt,
      })
      .from(itemStat)
      .where(
        and(
          eq(itemStat.userId, userId),
          eq(itemStat.packId, packId),
          eq(itemStat.itemId, itemId),
        ),
      ),
  ]);
  const item = totals.at(0);

  // Totals over no item stats are one row of nulls: an item never answered.
  if (!item || rounds.length === 0) {
    return null;
  }

  return {
    rightInARow: rightRun(rounds.map((r) => r.outcome)),
    averageMs: item.averageMs,
    wrongAnswers: wrongAnswers(rounds, WORDBOOK.wrongAnswersShown),
    recall: itemRecall(
      rounds.map((r) => ({ promptKind: r.kind, outcome: r.outcome, at: r.at })),
      new Date(),
    ),
    right: item.right,
    total: item.right + item.misses,
    firstSeenAt: item.firstSeenAt,
    games: gameRows(rounds),
  };
}

/**
 * One item's details from the account's round log. Null for an unknown pack,
 * an item that isn't in the pack or one never answered; the caller has read
 * the session.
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
