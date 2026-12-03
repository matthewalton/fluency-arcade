"use server";

import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";

import { HISTORY_LIMITS } from "@/config/game";
import { completedDay, isDailyRun, utcDay } from "@/game/daily";
import {
  isKindOf,
  MINIGAME_PROMPT_KINDS,
  type MinigameId,
  recordedDirection,
} from "@/game/minigames/ids";
import { totalsByItem } from "@/lib/itemTotals";
import { type MissedLists, missedListsOf } from "@/lib/missedLists";
import { listPacks, loadPack } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import { currentUserId } from "./auth";
import { getDb } from "./db";
import {
  dailyStreak,
  DIRECTIONS,
  duel,
  itemStat,
  OUTCOMES,
  PROMPT_KINDS,
  roundResult,
} from "./schema";
import { WORDBOOK_TAG } from "./wordbookPage";

const MAX_SCORE = 10_000_000;
const MAX_STAGE = 1_000;
const MAX_ID_LENGTH = 100;
/** Longer than any fuse, to allow for a throttled tab. */
const MAX_ANSWER_MS = 10 * 60_000;
const MAX_DURATION_MS = 12 * 60 * 60_000;

const id = z.string().min(1).max(MAX_ID_LENGTH);
const ms = (max: number) => z.int().min(0).max(max);

const roundSchema = z.strictObject({
  itemId: id,
  promptId: id,
  promptKind: z.enum(PROMPT_KINDS),
  outcome: z.enum(OUTCOMES),
  given: z.string().max(HISTORY_LIMITS.maxGivenLength).nullable(),
  answerMs: ms(MAX_ANSWER_MS).nullable(),
  stage: z.int().min(1).max(MAX_STAGE),
  /** Ms since the duel's first prompt; the server anchors it to its own clock. */
  atMs: ms(MAX_DURATION_MS),
});

const duelSchema = z.strictObject({
  /** Made by the browser, so a duel sent twice is only kept once. */
  id: z.uuid(),
  packId: id,
  minigameId: z.enum(
    Object.keys(MINIGAME_PROMPT_KINDS) as [MinigameId, ...MinigameId[]],
  ),
  direction: z.enum(DIRECTIONS).nullable(),
  score: z.int().min(0).max(MAX_SCORE),
  stageReached: z.int().min(1).max(MAX_STAGE),
  /** From the first prompt to game over or leaving. */
  durationMs: ms(MAX_DURATION_MS),
  rounds: z.array(roundSchema).min(1).max(HISTORY_LIMITS.maxRounds),
  /** Set when the duel is a daily challenge: the UTC day of the set it was dealt. */
  daily: z.strictObject({ day: z.iso.date() }).nullish(),
});

/** A duel as the browser sends it to word history (ADR 0008). */
export type DuelRecord = z.infer<typeof duelSchema>;
type RoundRecord = DuelRecord["rounds"][number];

const lookups = new WeakMap<
  LanguagePack,
  { words: Set<string>; gapTests: Map<string, string> }
>();

/** Word ids, and the item each gap prompt tests, retired ones included (ids are never reused). */
function lookup(pack: LanguagePack) {
  let found = lookups.get(pack);

  if (!found) {
    found = {
      words: new Set(pack.words.map((w) => w.id)),
      gapTests: new Map(pack.gaps.map((g) => [g.id, g.tests])),
    };
    lookups.set(pack, found);
  }

  return found;
}

/** Whether the round names a real item and prompt of the pack that this minigame can ask. */
function isValidRound(
  d: DuelRecord,
  pack: LanguagePack,
  r: RoundRecord,
): boolean {
  const kinds: readonly string[] = MINIGAME_PROMPT_KINDS[d.minigameId];

  if (!kinds.includes(r.promptKind)) {
    return false;
  }

  // A minigame with a direction asks every round that way; one without never does.
  if (!isKindOf(d.minigameId, d.direction, r.promptKind)) {
    return false;
  }

  if (r.atMs > d.durationMs || r.stage > d.stageReached) {
    return false;
  }

  if ((r.outcome === "timeout") !== (r.given === null && r.answerMs === null)) {
    return false;
  }

  const { words, gapTests } = lookup(pack);

  // Matching pairs asks words, like Word Strike.
  return r.promptKind === "gap"
    ? gapTests.get(r.promptId) === r.itemId
    : r.promptId === r.itemId && words.has(r.itemId);
}

/** The parts of a duel the daily checks look at. */
const runOf = (d: DuelRecord) => ({
  minigameId: d.minigameId,
  direction: d.direction,
  itemIds: d.rounds.map((r) => r.itemId),
});

async function parseDuel(input: unknown): Promise<DuelRecord | null> {
  const parsed = duelSchema.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const d = {
    ...parsed.data,
    direction: recordedDirection(parsed.data.minigameId, parsed.data.direction),
  };

  if (!listPacks().some((p) => p.id === d.packId)) {
    return null;
  }

  const pack = await loadPack(d.packId);

  if (!d.rounds.every((r) => isValidRound(d, pack, r))) {
    return null;
  }

  return !d.daily || isDailyRun(runOf(d), pack, d.daily.day) ? d : null;
}

/** Postgres unique violation, possibly wrapped by drizzle. */
function isDuplicate(error: unknown): boolean {
  for (
    let e = error;
    e && typeof e === "object";
    e = (e as { cause?: unknown }).cause
  ) {
    if ((e as { code?: unknown }).code === "23505") {
      return true;
    }
  }

  return false;
}

/**
 * The streak write for completing `day`: one more after yesterday, unchanged
 * on a second completion that day, else back to 1. `streakAfter`
 * (`src/game/daily.ts`) is the same rule; every expression here reads the
 * row as it was before the write.
 */
function keepStreak(userId: string, packId: string, day: string) {
  const next = sql`case when ${dailyStreak.lastDay} = excluded.last_day then ${dailyStreak.current}
    when ${dailyStreak.lastDay} = excluded.last_day - 1 then ${dailyStreak.current} + 1 else 1 end`;

  return getDb()
    .insert(dailyStreak)
    .values({ userId, packId, lastDay: day, current: 1, best: 1 })
    .onConflictDoUpdate({
      target: [dailyStreak.userId, dailyStreak.packId],
      set: {
        lastDay: day,
        current: next,
        best: sql`greatest(${dailyStreak.best}, ${next})`,
      },
    });
}

/**
 * Record a finished or abandoned duel in the signed-in account's word history:
 * the duel, its round log and item stats, in one transaction. Does nothing for
 * a guest or for a duel that doesn't match the pack.
 */
export async function recordDuel(input: unknown): Promise<void> {
  const userId = await currentUserId();

  if (!userId) {
    return;
  }

  const d = await parseDuel(input);

  if (!d) {
    return;
  }

  // Times come from the server's clock; the browser only sends offsets.
  const endedAt = new Date();
  const startedAt = new Date(endedAt.getTime() - d.durationMs);
  const rounds = d.rounds.map((r) => ({
    r,
    at: new Date(startedAt.getTime() + r.atMs),
  }));
  const db = getDb();
  // A daily challenge counts once all of its items were asked, win or lose,
  // and only on the day it was dealt (a run that crossed midnight is kept as plain history).
  const today = utcDay(endedAt);
  const countedDay = d.daily
    ? completedDay(
        { ...runOf(d), day: d.daily.day },
        await loadPack(d.packId),
        today,
      )
    : null;

  try {
    // neon-http runs a batch as one transaction. A duel id sent before fails
    // the insert, so the batch rolls back and nothing is counted twice.
    await db.batch([
      db.insert(duel).values({
        id: d.id,
        userId,
        packId: d.packId,
        minigameId: d.minigameId,
        direction: d.direction,
        score: d.score,
        stageReached: d.stageReached,
        rounds: d.rounds.length,
        startedAt,
        endedAt,
      }),
      db.insert(roundResult).values(
        rounds.map(({ r, at }) => ({
          duelId: d.id,
          userId,
          packId: d.packId,
          itemId: r.itemId,
          promptId: r.promptId,
          promptKind: r.promptKind,
          outcome: r.outcome,
          given: r.given,
          answerMs: r.answerMs,
          stage: r.stage,
          at,
        })),
      ),
      db
        .insert(itemStat)
        .values(
          totalsByItem(rounds).map((t) => ({ userId, packId: d.packId, ...t })),
        )
        .onConflictDoUpdate({
          target: [
            itemStat.userId,
            itemStat.packId,
            itemStat.itemId,
            itemStat.promptKind,
          ],
          set: {
            right: sql`${itemStat.right} + excluded.right`,
            wrong: sql`${itemStat.wrong} + excluded.wrong`,
            timeouts: sql`${itemStat.timeouts} + excluded.timeouts`,
            // A miss this duel resets the run; otherwise this duel's right answers extend it.
            streak: sql`case when excluded.last_missed_at is null then ${itemStat.streak} + excluded.streak else excluded.streak end`,
            lastOutcome: sql`excluded.last_outcome`,
            lastSeenAt: sql`excluded.last_seen_at`,
            lastMissedAt: sql`coalesce(excluded.last_missed_at, ${itemStat.lastMissedAt})`,
          },
        }),
      ...(countedDay ? [keepStreak(userId, d.packId, countedDay)] : []),
    ]);
  } catch (error) {
    if (isDuplicate(error)) {
      return;
    }

    throw error;
  }

  // New answers change the Wordbook; this also clears the browser's cached pages.
  updateTag(WORDBOOK_TAG);
}

/**
 * The signed-in account's missed items for each prompt kind asked for: ids
 * whose last outcome in that kind wasn't right, for comebacks and practice.
 * One read for every kind, so the action queue isn't held up. Null for a guest.
 */
export async function loadMissedLists(
  packId: unknown,
  promptKinds: unknown,
): Promise<MissedLists | null> {
  const userId = await currentUserId();

  if (!userId) {
    return null;
  }

  const kinds = z
    .array(z.enum(PROMPT_KINDS))
    .min(1)
    .max(PROMPT_KINDS.length)
    .safeParse(promptKinds);

  if (!kinds.success) {
    return {};
  }

  // Not a pack: nothing missed in it.
  if (typeof packId !== "string" || !listPacks().some((p) => p.id === packId)) {
    return missedListsOf(kinds.data, []);
  }

  const rows = await getDb()
    .select({ itemId: itemStat.itemId, promptKind: itemStat.promptKind })
    .from(itemStat)
    .where(
      and(
        eq(itemStat.userId, userId),
        eq(itemStat.packId, packId),
        inArray(itemStat.promptKind, kinds.data),
        ne(itemStat.lastOutcome, "correct"),
      ),
    );

  return missedListsOf(kinds.data, rows);
}
