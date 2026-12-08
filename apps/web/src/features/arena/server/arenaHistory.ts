import { ARENA_ID } from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import { BOARD_SEPARATOR } from "@fluency-arcade/core/features/versus/versusPairs";
import type { PromptKind, Reason } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { sha256Hex } from "@/features/versus/server/versusRules";

import { getDb } from "../../../server/db";
import { addItemStats } from "../../../server/itemStats";
import { duel, roundResult } from "../../../server/schema";
import { type ArenaRow, itemsOf, type Match } from "./arenaReferee";
import { rateChallenges } from "./challengeRatings";

import "server-only";

/** One round as word history keeps it. */
interface HistoryRound {
  itemId: string;
  promptId: string;
  promptKind: PromptKind;
  outcome: Reason;
  given: string | null;
  answerMs: number | null;
  at: Date;
  stage: number;
}

/**
 * A decided challenge's rounds for word history: one, or on a matching board
 * one per pair, each right if claimed and otherwise the board's miss.
 */
function historyRounds(pack: LanguagePack, row: ArenaRow): HistoryRound[] {
  const { outcome, resolvedAt } = row;

  if (!outcome || !resolvedAt) {
    return [];
  }

  const answerMs =
    outcome === "timeout"
      ? null
      : Math.max(0, resolvedAt.getTime() - row.startsAt.getTime());
  const base = { answerMs, at: resolvedAt, stage: row.n };

  if (row.minigame === "matching-pairs") {
    return row.promptId.split(BOARD_SEPARATOR).map((itemId) => {
      const claimed = row.pairs?.includes(itemId) ?? false;

      return {
        ...base,
        itemId,
        promptId: itemId,
        promptKind: row.promptKind,
        outcome: claimed ? "correct" : outcome,
        given: null,
      };
    });
  }

  return itemsOf(pack, row).map((itemId) => ({
    ...base,
    itemId,
    promptId: row.promptId,
    promptKind: row.promptKind,
    outcome,
    given: row.given,
  }));
}

/** The one recorded game a player's match is, fixed by the match and the account. */
function matchDuelId(matchId: string, userId: string): string {
  const h = sha256Hex(`arena:${matchId}:${userId}`);

  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/**
 * One player's decided challenges in their word history (ADR 0008), as
 * writes for the match's end batch: the match's recorded game, the round
 * log, item stats, and challenge ratings moved against the player's Arena
 * rating (#513). Challenges still open when the match ended aren't kept.
 */
export function arenaHistoryWrites(
  pack: LanguagePack,
  match: Match,
  seat: Seat,
  player: { userId: string; packId: string; rating: number },
  rounds: readonly ArenaRow[],
  now: Date,
) {
  const mine = rounds
    .filter((r) => r.seat === seat)
    .flatMap((r) => historyRounds(pack, r));

  if (mine.length === 0) {
    return [];
  }

  const db = getDb();
  const id = matchDuelId(match.id, player.userId);
  const { userId, packId } = player;

  return [
    db
      .insert(duel)
      .values({
        id,
        userId,
        packId,
        // Arena mixes every format; it never counts as a best score.
        minigameId: ARENA_ID,
        direction: null,
        mode: "arena",
        score: 0,
        stageReached: mine.at(-1)?.stage ?? 0,
        rounds: mine.length,
        startedAt: mine[0].at,
        endedAt: now,
      })
      .onConflictDoNothing(),
    db
      .insert(roundResult)
      .values(mine.map((r) => ({ ...r, duelId: id, userId, packId }))),
    addItemStats(
      userId,
      packId,
      mine.map((r) => ({ r, at: r.at })),
    ),
    ...rateChallenges(pack, mine, player.rating),
  ];
}
