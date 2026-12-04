/**
 * Unit tests for resolving a round: hearts, score, combo and comebacks.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type DuelState, initialDuel } from "./duel.ts";
import { resolveRound } from "./resolveRound.ts";
import type { Round } from "./types.ts";

const lang = { lang: "xx", dir: "ltr" as const };

const round: Round = {
  itemId: "item",
  promptId: "word",
  tier: 2,
  promptKind: "gap",
  hint: "",
  prompt: { ...lang, text: "a ___ c" },
  gap: { before: "a ", after: " c" },
  accepted: ["b"],
  reveal: { ...lang, text: "b" },
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
  options: ["b", "d"],
};

function playing(extra: Partial<DuelState> = {}): DuelState {
  return {
    ...initialDuel(round, { minigame: "word-strike" }),
    phase: "playing",
    startedAt: 100,
    roundShownAt: 400,
    ...extra,
  };
}

describe("resolveRound", () => {
  it("ignores a pick when no round is playing", () => {
    const idle = initialDuel(round, { minigame: "word-strike" });

    assert.equal(
      resolveRound(idle, { loser: "rival", reason: "correct", at: 1 }),
      idle,
    );
  });

  it("scores a right answer by tier and combo, and logs the round", () => {
    const after = resolveRound(playing({ combo: 2 }), {
      loser: "rival",
      reason: "correct",
      given: "b",
      at: 1000,
    });

    assert.equal(after.phase, "resolving");
    assert.equal(after.combo, 3);
    assert.equal(after.score, 60);
    assert.equal(after.outcome?.points, 60);
    assert.equal(after.hearts.rival, playing().hearts.rival - 1);
    assert.deepEqual(after.rounds.at(-1), {
      round,
      reason: "correct",
      given: "b",
      answerMs: 600,
      atMs: 900,
      stage: 1,
    });
  });

  it("breaks your heart and the combo on a miss", () => {
    const after = resolveRound(playing({ combo: 4, fxKey: 7 }), {
      loser: "you",
      reason: "timeout",
      at: 1000,
    });

    assert.equal(after.combo, 0);
    assert.equal(after.score, 0);
    assert.equal(after.hearts.you, playing().hearts.you - 1);
    assert.equal(after.hurtKey, 8);
    assert.equal(after.rounds.at(-1)?.answerMs, null);
  });

  it("counts one comeback per last-missed item", () => {
    const after = resolveRound(playing({ lastMissed: ["item", "other"] }), {
      loser: "rival",
      reason: "correct",
      at: 1000,
    });

    assert.equal(after.outcome?.comeback, true);
    assert.deepEqual(after.lastMissed, ["other"]);
  });

  it("ends the duel on your last heart, with a new best", () => {
    const after = resolveRound(
      playing({ hearts: { you: 1, rival: 3 }, score: 30, best: 20 }),
      { loser: "you", reason: "wrong", given: "d", at: 1000 },
    );

    assert.equal(after.outcome?.gameOver, true);
    assert.equal(after.newBest, true);
    assert.equal(after.best, 30);
  });
});
