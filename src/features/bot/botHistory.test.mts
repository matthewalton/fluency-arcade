/**
 * Unit tests for what a bot game adds to the player's word history (#452,
 * ADR 0008): versus's round rule (#425) with the bot as the rival, kept as
 * one recorded game with mode `bot`, which says which bot it was and how it
 * ended (#451).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { HISTORY_LIMITS } from "../../config/game.ts";
import {
  boardTimedOut,
  botEnding,
  botRecord,
  botRounds,
  heartsResult,
  roundTimedOut,
  youAnswered,
  youPaired,
} from "./botHistory.ts";

const asked = { itemId: "w1", promptId: "w1", promptKind: "toTarget" as const };
/** performance.now when the match's first prompt showed. */
const startedAt = 10_000;

describe("youAnswered and roundTimedOut", () => {
  it("keep a right answer as right, with what you gave and your answer time", () => {
    assert.deepEqual(
      botRounds(youAnswered(asked, "소풍", true, 11_000, 12_200), 1, startedAt),
      [
        {
          ...asked,
          outcome: "correct",
          given: "소풍",
          answerMs: 1200,
          stage: 1,
          atMs: 2200,
        },
      ],
    );
  });

  it("keep a wrong answer as a miss, even if the bot takes the round after", () => {
    assert.deepEqual(
      botRounds(youAnswered(asked, "x", false, 11_000, 11_800), 2, startedAt),
      [
        {
          ...asked,
          outcome: "wrong",
          given: "x",
          answerMs: 800,
          stage: 2,
          atMs: 1800,
        },
      ],
    );
  });

  it("keep too slow when the fuse ran out and you never answered", () => {
    assert.deepEqual(
      botRounds(roundTimedOut(asked, null, 16_000), 3, startedAt),
      [
        {
          ...asked,
          outcome: "timeout",
          given: null,
          answerMs: null,
          stage: 3,
          atMs: 6000,
        },
      ],
    );
  });

  it("keep nothing more when the fuse ran out after your wrong answer", () => {
    assert.deepEqual(
      botRounds(roundTimedOut(asked, "x", 16_000), 3, startedAt),
      [],
    );
  });
});

const text = (t: string) => ({ text: t, lang: "x", dir: "ltr" as const });
const pair = (id: string) => ({
  itemId: id,
  tier: 1,
  word: text(`${id}-word`),
  meaning: text(`${id}-meaning`),
});
/** A board of three pairs; a tile's key is its item and side. */
const board = {
  itemId: "a",
  promptId: "a",
  promptKind: "matchToTarget" as const,
  board: {
    id: "a,b,c",
    pairs: [pair("a"), pair("b"), pair("c")],
    tiles: [],
    locked: [],
  },
};
const rank = (option: string) => `k:${option}`;

describe("youPaired and boardTimedOut", () => {
  it("keep your pair as right for its word", () => {
    const rows = botRounds(
      youPaired(board, rank, "k:b:meaning+k:b:word", "b", 11_000, 13_000),
      1,
      startedAt,
    );

    assert.deepEqual(
      rows.map((r) => [r.itemId, r.outcome, r.given, r.answerMs]),
      [["b", "correct", "b-meaning", 2000]],
    );
  });

  it("keep a wrong pair as a miss for its word tile", () => {
    const rows = botRounds(
      youPaired(board, rank, "k:c:meaning+k:a:word", null, 11_000, 11_700),
      1,
      startedAt,
    );

    assert.deepEqual(
      rows.map((r) => [r.itemId, r.outcome, r.given]),
      [["a", "wrong", "c-meaning"]],
    );
  });

  it("keep too slow, once, for the board's first pair left when its fuse runs out", () => {
    const rows = botRounds(
      boardTimedOut(board, { p1: ["a"], p2: [] }, 16_000),
      1,
      startedAt,
    );

    assert.deepEqual(
      rows.map((r) => [r.itemId, r.outcome]),
      [["b", "timeout"]],
    );
  });
});

describe("botRecord", () => {
  const meta = {
    packId: "ko",
    minigameId: "word-strike" as const,
    direction: "toTarget" as const,
  };
  const round = (stage: number, atMs: number) => ({
    ...asked,
    outcome: "wrong" as const,
    given: "x",
    answerMs: 500,
    stage,
    atMs,
  });

  it("is a bot game with no score, its stage the last round played", () => {
    const record = botRecord(
      "id-1",
      meta,
      [round(1, 900), round(3, 4000)],
      4,
      startedAt,
      startedAt + 5000.4,
    );

    assert.deepEqual(record, {
      id: "id-1",
      ...meta,
      mode: "bot",
      score: 0,
      stageReached: 4,
      durationMs: 5000,
      rounds: [round(1, 900), round(3, 4000)],
    });
  });

  it("keeps no direction for a game without one", () => {
    const record = botRecord(
      "id-2",
      { ...meta, minigameId: "matching-pairs" },
      [round(1, 900)],
      1,
      startedAt,
      startedAt + 1000,
    );

    assert.equal(record.direction, null);
  });

  it("keeps at most the rounds word history takes", () => {
    const many = Array.from({ length: HISTORY_LIMITS.maxRounds + 5 }, () =>
      round(1, 10),
    );

    assert.equal(
      botRecord("id-3", meta, many, 1, startedAt, startedAt + 100).rounds
        .length,
      HISTORY_LIMITS.maxRounds,
    );
  });
});

describe("heartsResult", () => {
  it("is won once the bot's hearts are gone, lost once yours are", () => {
    assert.equal(heartsResult({ you: 2, rival: 0 }), "won");
    assert.equal(heartsResult({ you: 0, rival: 1 }), "lost");
  });

  it("is null while both sides have hearts left", () => {
    assert.equal(heartsResult({ you: 1, rival: 3 }), null);
  });
});

describe("botEnding", () => {
  it("keeps the bot and how the match ended", () => {
    assert.deepEqual(botEnding("sage", "drawn"), {
      bot: "sage",
      botResult: "drawn",
    });
  });

  it("counts a match left before it ended as lost", () => {
    assert.deepEqual(botEnding("pip", null), { bot: "pip", botResult: "lost" });
  });
});
