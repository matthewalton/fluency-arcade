import { randomUUID } from "node:crypto";

import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { PromptKind, Reason } from "@fluency-arcade/core/game/types";
import gaps from "@fluency-arcade/core/packs/es-en/gaps.json";
import words from "@fluency-arcade/core/packs/es-en/words.json";

import { totalsByItem } from "../../src/features/wordbook/itemTotals";
import * as schema from "../../src/server/schema";
import { PACK } from "./guest";
import { testDb } from "./signedIn";

/**
 * Word history seeded straight into the test database, as recording each
 * duel in turn would store it (ADR 0008), for tests that need more of it than
 * a game could play. The words and gap sentences are PACK's.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** PACK's words still asked, in pack order. */
export const WORDS = words.filter((w) => !("retired" in w && w.retired));

/** PACK's first gap sentence still asked. */
export const GAP = gaps.find((g) => !("retired" in g && g.retired)) ?? gaps[0];

type Round = {
  itemId: string;
  promptId: string;
  promptKind: PromptKind;
  outcome: Reason;
  given: string | null;
  answerMs: number | null;
};

/** Word Strike, the meaning shown: a right answer in the target language. */
export const right = (word: (typeof WORDS)[number]): Round => ({
  itemId: word.id,
  promptId: word.id,
  promptKind: "toTarget",
  outcome: "correct",
  given: word.target,
  answerMs: 2000,
});

/** Word Strike, the meaning shown: `given` typed instead of the word. */
export const wrong = (word: (typeof WORDS)[number], given = "zzzz"): Round => ({
  ...right(word),
  outcome: "wrong",
  given,
  answerMs: 3000,
});

/** Gap Guard: the gap sentence's wrong option picked. */
export const wrongGap = (): Round => ({
  itemId: GAP.tests,
  promptId: GAP.id,
  promptKind: "gap",
  outcome: "wrong",
  given: GAP.options.find((o) => o !== GAP.answer) ?? null,
  answerMs: 2500,
});

export type SeedDuel = {
  daysAgo: number;
  rounds: Round[];
  minigameId?: MinigameId;
};

/** Stores the duels, oldest first, with their rounds and the item stats they add up to. */
export async function seedHistory(userId: string, duels: SeedDuel[]) {
  const now = Date.now();
  const played: { duelId: string; r: Round; at: Date }[] = [];
  const duelRows = [...duels]
    .sort((a, b) => b.daysAgo - a.daysAgo)
    .map((d, n): typeof schema.duel.$inferInsert => {
      const id = randomUUID();
      // A minute apart within a day, so the order is the order given.
      const startedAt = new Date(
        now - d.daysAgo * DAY_MS - 60 * 60_000 + n * 60_000,
      );
      const minigameId = d.minigameId ?? "word-strike";

      d.rounds.forEach((r, i) =>
        played.push({
          duelId: id,
          r,
          at: new Date(startedAt.getTime() + (i + 1) * 1000),
        }),
      );

      return {
        id,
        userId,
        packId: PACK,
        minigameId,
        direction: minigameId === "word-strike" ? "toTarget" : null,
        score: 0,
        stageReached: 1,
        rounds: d.rounds.length,
        startedAt,
        endedAt: new Date(startedAt.getTime() + (d.rounds.length + 1) * 1000),
      };
    });

  await testDb.batch([
    testDb.insert(schema.duel).values(duelRows),
    testDb.insert(schema.roundResult).values(
      played.map(({ duelId, r, at }) => ({
        duelId,
        userId,
        packId: PACK,
        ...r,
        stage: 1,
        at,
      })),
    ),
    testDb
      .insert(schema.itemStat)
      .values(
        totalsByItem(played).map((t) => ({ userId, packId: PACK, ...t })),
      ),
  ]);
}
