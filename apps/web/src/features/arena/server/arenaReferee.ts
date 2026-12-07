import { ARENA, COUNTDOWN_MS, RULES } from "@fluency-arcade/core/config/game";
import { gapsByItem } from "@fluency-arcade/core/game/minigames/gap-guard/gapGuardRounds";
import {
  isBuildable,
  sentenceWords,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { sameAnswer } from "@fluency-arcade/core/game/minigames/shared/sameAnswer";
import {
  askableGaps,
  askableWords,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { and, asc, eq, inArray, isNull, lt } from "drizzle-orm";

import { sha256Hex } from "@/features/versus/server/versusRules";
import { otherSeat, type Seat } from "@/features/versus/versus";
import { BOARD_SEPARATOR } from "@/features/versus/versusPairs";
import { roundDeadline } from "@/features/versus/versusRounds";

import { getDb } from "../../../server/db";
import { arenaMatch, arenaRound, itemStat } from "../../../server/schema";
import { nextAttacks } from "../arenaAttacks";
import { type ArenaPools, dealChallenge } from "../arenaDeal";
import { arenaFuseMs, arenaHearts, arenaLoser } from "../arenaRules";
import { attackStateOf } from "./arenaCharge";
import { challengeRatings } from "./challengeRatings";

import "server-only";

/**
 * The Arena referee (#418, ADR 0012's pattern): it deals each player's
 * challenges, ends the ones past their deadline, and decides when the match
 * is lost. Rows are the truth; every write that decides something is one
 * conditional statement, so two browsers and a retry agree.
 */

export type Match = typeof arenaMatch.$inferSelect;
export type ArenaRow = typeof arenaRound.$inferSelect;

/** The seat an account holds in the match, if either. */
export function seatOfUser(match: Match, userId: string): Seat | null {
  if (match.p1UserId === userId) {
    return "p1";
  }

  return match.p2UserId === userId ? "p2" : null;
}

/** A seat's account, pack and rating when the match started; null for an empty PLAYER 2 seat. */
export function seatPlayerOf(match: Match, seat: Seat) {
  const p =
    seat === "p1"
      ? {
          userId: match.p1UserId,
          packId: match.p1PackId,
          rating: match.p1RatingBefore,
        }
      : {
          userId: match.p2UserId,
          packId: match.p2PackId,
          rating: match.p2RatingBefore,
        };

  return p.packId == null || p.rating == null
    ? null
    : { userId: p.userId, packId: p.packId, rating: p.rating };
}

/**
 * Challenge `n` of `seat`'s rank: fixed by the match's id (which only its
 * players learn), the seat and the challenge, so its options and tiles never
 * change and can't be worked out by anyone else.
 */
export const arenaRank =
  (matchId: string, seat: Seat, n: number) =>
  (option: string): string =>
    sha256Hex(`arena:${matchId}:${seat}:${n}:${option}`);

export async function loadMatch(id: string): Promise<Match | null> {
  const rows = await getDb()
    .select()
    .from(arenaMatch)
    .where(eq(arenaMatch.id, id));

  return rows.at(0) ?? null;
}

export async function loadRounds(matchId: string): Promise<ArenaRow[]> {
  return getDb()
    .select()
    .from(arenaRound)
    .where(eq(arenaRound.matchId, matchId))
    .orderBy(asc(arenaRound.seat), asc(arenaRound.n));
}

/** The items a dealt challenge asks: its word, the item its gap sentence tests, or a board's words. */
export function itemsOf(pack: LanguagePack, row: ArenaRow): string[] {
  switch (row.minigame) {
    case "matching-pairs":
      return row.promptId.split(BOARD_SEPARATOR);
    case "gap-guard":

    case "sentence-building": {
      const tests = pack.gaps.find((g) => g.id === row.promptId)?.tests;

      return tests ? [tests] : [];
    }

    case "word-strike":
    case "multiple-choice":
    case "listening":
      return [row.promptId];

    default: {
      const unhandled: never = row.minigame;

      throw new Error(`Unknown Arena format ${String(unhandled)}`);
    }
  }
}

/** What the pack can deal, by format. */
function poolsOf(pack: LanguagePack): ArenaPools {
  const words = askableWords(pack);
  const byId = new Map(words.map((w) => [w.id, w]));
  const gaps = askableGaps(pack);
  const ids = (m: Map<string, { id: string }[]>) =>
    new Map([...m].map(([item, list]) => [item, list.map((g) => g.id)]));
  const short = gaps.filter(
    (g) => isBuildable(g) && sentenceWords(g).length <= ARENA.sentenceWords.max,
  );

  return {
    words: words.map((w) => w.id),
    gaps: ids(gapsByItem(gaps)),
    sentences: ids(gapsByItem(short)),
    clashes: (a, b) => {
      const wa = byId.get(a);
      const wb = byId.get(b);

      return wa != null && wb != null && sameAnswer(pack, wa, wb);
    },
  };
}

/** The account's missed challenges in the pack, as `itemId:promptKind`: those whose last outcome was a miss. */
async function readMissed(
  userId: string,
  packId: string,
): Promise<Set<string>> {
  const rows = await getDb()
    .select({ itemId: itemStat.itemId, promptKind: itemStat.promptKind })
    .from(itemStat)
    .where(
      and(
        eq(itemStat.userId, userId),
        eq(itemStat.packId, packId),
        inArray(itemStat.lastOutcome, ["wrong", "timeout"]),
      ),
    );

  return new Set(rows.map((r) => `${r.itemId}:${r.promptKind}`));
}

/** Hearts broken so far, both players together: each speeds up the fuse. */
const heartsLost = (rounds: readonly ArenaRow[]) => {
  const hearts = arenaHearts(rounds);

  return 2 * RULES.startHearts - hearts.p1 - hearts.p2;
};

/**
 * Deals `seat` its next challenge once its last one is decided, from its own
 * pack, starting after the outcome's pause (the first after the countdown),
 * with the attacks that have landed on them since their last (#515).
 * Only the seat's own requests deal for it, so a player who has gone stops
 * being dealt. Inserting a challenge already dealt does nothing, so two
 * requests at once deal it once. A pack with nothing left to deal this match
 * deals nothing.
 */
export async function dealNext(
  match: Match,
  seat: Seat,
  rounds: readonly ArenaRow[],
  listens: boolean,
  now: Date,
): Promise<boolean> {
  const player = seatPlayerOf(match, seat);
  const mine = rounds.filter((r) => r.seat === seat);
  const last = mine.at(-1);

  if (
    match.endedAt ||
    !player?.userId ||
    !seatPlayerOf(match, otherSeat(seat)) ||
    (last && !last.outcome)
  ) {
    return false;
  }

  const [pack, ratings, missed] = await Promise.all([
    loadPack(player.packId),
    challengeRatings(player.packId),
    readMissed(player.userId, player.packId),
  ]);
  const attacks = nextAttacks(
    attackStateOf(match, rounds),
    seat,
    mine.map((r) => r.attacks ?? []),
    now.getTime(),
  );
  const dealt = dealChallenge(poolsOf(pack), ratings, {
    player: player.rating,
    missed,
    used: new Set(mine.flatMap((r) => itemsOf(pack, r))),
    previous: last?.minigame ?? null,
    listens,
    spike: attacks.includes("spike"),
  });

  if (!dealt) {
    return false;
  }

  const fuseMs = arenaFuseMs(
    dealt.minigame,
    heartsLost(rounds),
    attacks.includes("rush"),
  );
  const startsAt = last?.resolvedAt
    ? Math.max(now.getTime(), last.resolvedAt.getTime() + ARENA.outcomePauseMs)
    : now.getTime() + COUNTDOWN_MS;

  await getDb()
    .insert(arenaRound)
    .values({
      matchId: match.id,
      seat,
      n: (last?.n ?? 0) + 1,
      minigame: dealt.minigame,
      promptId: dealt.promptId,
      promptKind: dealt.promptKind,
      fuseMs,
      startsAt: new Date(startsAt),
      deadline: new Date(roundDeadline(dealt.minigame, startsAt, fuseMs)),
      rating: dealt.rating,
      attacks,
    })
    .onConflictDoNothing();

  return true;
}

/**
 * Ends the match's open challenges past their deadline (and its grace for
 * the trip to the server) as too slow, for both players. Never once the
 * match has ended.
 */
export async function expireOverdue(match: Match, now: Date): Promise<number> {
  if (match.endedAt) {
    return 0;
  }

  const expired = await getDb()
    .update(arenaRound)
    .set({ outcome: "timeout", resolvedAt: now })
    .where(
      and(
        eq(arenaRound.matchId, match.id),
        isNull(arenaRound.outcome),
        lt(arenaRound.deadline, new Date(now.getTime() - ARENA.graceMs)),
      ),
    )
    .returning({ seat: arenaRound.seat });

  return expired.length;
}

/** The seat out of hearts by these rounds, if either. */
export const outOfHearts = (rounds: readonly ArenaRow[]): Seat | null =>
  arenaLoser(rounds);
