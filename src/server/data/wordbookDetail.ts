/**
 * The Wordbook's read for an opened row's details. Not a cached screen read like the
 * rest of `data/`: the word stats route (`/api/packs/[packId]/words/[itemId]/stats`)
 * serves it, and TanStack Query keeps it in the browser.
 */
import { and, desc, eq } from "drizzle-orm";

import { WORDBOOK } from "@/config/game";
import { rightRun } from "@/lib/wordbookRun";
import { type WrongAnswer, wrongAnswers } from "@/lib/wrongAnswers";
import { listPacks } from "@/packs";

import { currentUserId } from "../auth";
import { getDb } from "../db";
import { itemStat, roundResult } from "../schema";
import { loadItemIds } from "./wordbookItems";
import { averageOf } from "./wordbookTotals";

import "server-only";

/** What the round log adds when a wordbook row opens. */
export type WordbookDetail = {
  /** Right answers in a row, newest first, across prompt kinds. */
  rightInARow: number;
  /** Mean time to answer over every round, timeouts left out; null if never answered. */
  averageMs: number | null;
  /** Distinct wrong answers, most often given first. */
  wrongAnswers: WrongAnswer[];
};

/**
 * One item's details from the account's round log: its right answers in a
 * row, average answer time and the wrong answers given. The caller checks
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
        kind: roundResult.promptKind,
        outcome: roundResult.outcome,
        given: roundResult.given,
      })
      .from(roundResult)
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
  };
}

const isPackId = (id: unknown): id is string =>
  typeof id === "string" && listPacks().some((p) => p.id === id);

/**
 * One item's details from the signed-in account's round log. Null for a
 * guest, an unknown pack or an item that isn't in the pack.
 */
export async function loadWordbookItem(
  packId: unknown,
  itemId: unknown,
): Promise<WordbookDetail | null> {
  const userId = await currentUserId();

  if (
    !userId ||
    !isPackId(packId) ||
    typeof itemId !== "string" ||
    !(await loadItemIds(packId)).has(itemId)
  ) {
    return null;
  }

  return loadItemDetail(userId, packId, itemId);
}
