/**
 * Unit tests for the duel as word history keeps it (ADR 0008).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { HISTORY_LIMITS } from "../../config/game.ts";
import type { PlayedRound, Round } from "../../game/types.ts";
import { duelRecordOf } from "./duelRecord.ts";

const lang = { lang: "xx", dir: "ltr" as const };
const round: Round = {
  itemId: "gato.cat",
  promptId: "gato.cat.toTarget",
  tier: 1,
  promptKind: "toTarget",
  prompt: { ...lang, text: "cat" },
  accepted: ["gato"],
  reveal: { ...lang, text: "gato" },
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
};
const META = {
  packId: "es-en",
  minigameId: "word-strike",
  direction: "toTarget",
} as const;
const played = (over: Partial<PlayedRound>): PlayedRound => ({
  round,
  reason: "correct",
  given: "gato",
  answerMs: 1200.4,
  atMs: 1500.6,
  stage: 1,
  ...over,
});

describe("duelRecordOf", () => {
  it("is a solo duel with its score, stage, whole-ms duration and each round's outcome", () => {
    const record = duelRecordOf(
      "id-1",
      META,
      {
        score: 110,
        stage: 2,
        startedAt: 1000,
        rounds: [played({}), played({ reason: "wrong", given: "gata" })],
      },
      9000.7,
    );

    assert.deepEqual(record, {
      id: "id-1",
      ...META,
      daily: undefined,
      mode: "solo",
      score: 110,
      stageReached: 2,
      durationMs: 8001,
      rounds: [
        {
          itemId: "gato.cat",
          promptId: "gato.cat.toTarget",
          promptKind: "toTarget",
          outcome: "correct",
          given: "gato",
          answerMs: 1200,
          stage: 1,
          atMs: 1501,
        },
        {
          itemId: "gato.cat",
          promptId: "gato.cat.toTarget",
          promptKind: "toTarget",
          outcome: "wrong",
          given: "gata",
          answerMs: 1200,
          stage: 1,
          atMs: 1501,
        },
      ],
    });
  });

  it("keeps no answer and no answer time for a timeout", () => {
    const timeout = duelRecordOf(
      "id-1",
      META,
      {
        score: 0,
        stage: 1,
        startedAt: 0,
        rounds: [
          played({ reason: "timeout", given: undefined, answerMs: null }),
        ],
      },
      10,
    ).rounds.at(0);

    assert.deepEqual(
      { given: timeout?.given, answerMs: timeout?.answerMs },
      { given: null, answerMs: null },
    );
  });

  it("cuts a long answer and a long duel to word history's limits, and never sends a negative duration", () => {
    const record = duelRecordOf(
      "id-1",
      META,
      {
        score: 0,
        stage: 1,
        startedAt: 500,
        rounds: Array.from({ length: HISTORY_LIMITS.maxRounds + 5 }, () =>
          played({ reason: "wrong", given: "x".repeat(300) }),
        ),
      },
      100,
    );

    assert.equal(record.rounds.length, HISTORY_LIMITS.maxRounds);
    assert.equal(
      record.rounds.at(0)?.given?.length,
      HISTORY_LIMITS.maxGivenLength,
    );
    assert.equal(record.durationMs, 0);
  });

  it("carries a daily challenge's day", () => {
    const record = duelRecordOf(
      "id-1",
      { ...META, daily: { day: "2026-12-06" } },
      { score: 0, stage: 1, startedAt: 0, rounds: [played({})] },
      10,
    );

    assert.deepEqual(record.daily, { day: "2026-12-06" });
  });
});
