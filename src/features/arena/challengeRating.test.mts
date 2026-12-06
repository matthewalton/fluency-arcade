/**
 * Unit tests for challenge ratings: the tier seed and the Elo step.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  kFactor,
  packChallenges,
  ratingAfter,
  seedRating,
  tierRange,
} from "./challengeRating.ts";

describe("a challenge's seed", () => {
  const three = tierRange([{ tier: 2 }, { tier: 1 }, { tier: 3 }]);

  it("spreads a pack's three tiers evenly from 800 to 1600", () => {
    assert.deepEqual(
      [1, 2, 3].map((t) => seedRating(t, three)),
      [800, 1200, 1600],
    );
  });

  it("spreads only the tiers the pack has", () => {
    const two = tierRange([{ tier: 1 }, { tier: 2 }, { tier: 1 }]);

    assert.deepEqual(
      [1, 2].map((t) => seedRating(t, two)),
      [800, 1600],
    );
  });

  it("is the middle, 1200, in a pack of one tier", () => {
    assert.equal(seedRating(1, tierRange([{ tier: 1 }])), 1200);
  });
});

describe("K", () => {
  it("is 32 for the first 20 answers, 16 up to 100, then 8", () => {
    assert.deepEqual(
      [0, 19, 20, 99, 100, 5000].map(kFactor),
      [32, 32, 16, 16, 8, 8],
    );
  });
});

describe("the Elo step against a 1200 player", () => {
  const cases = [
    // rating, answers, outcome, after
    [1200, 0, "correct", 1184],
    [1200, 0, "wrong", 1216],
    [1200, 0, "timeout", 1216],
    [1200, 20, "correct", 1192],
    [1200, 20, "wrong", 1208],
    [1200, 100, "correct", 1196],
    [1200, 100, "timeout", 1204],
    // A hard challenge loses more to a right answer than it gains from a miss.
    [1600, 0, "correct", 1571],
    [1600, 0, "wrong", 1603],
    [800, 0, "correct", 797],
    [800, 0, "wrong", 829],
  ] as const;

  for (const [rating, answers, outcome, after] of cases) {
    it(`${String(rating)} after ${String(answers)} answers, ${outcome}: ${String(after)}`, () => {
      assert.equal(ratingAfter({ rating, answers }, 1200, outcome), after);
    });
  }
});

describe("the Elo step's clamp", () => {
  it("never rates a challenge above 2400", () => {
    assert.equal(
      ratingAfter({ rating: 2395, answers: 0 }, 2400, "wrong"),
      2400,
    );
  });

  it("never rates a challenge below 400", () => {
    assert.equal(ratingAfter({ rating: 410, answers: 0 }, 400, "correct"), 400);
  });
});

describe("a pack's challenges", () => {
  const seeds: Record<string, number> = { w1: 800, w2: 1600, g1: 1200 };
  const list = (stored: Parameters<typeof packChallenges>[2] = []) =>
    packChallenges(
      { words: ["w1", "w2"], gapTests: ["g1", "w2", "g1"] },
      (itemId) => seeds[itemId] ?? 0,
      stored,
    );
  const keys = (cs: ReturnType<typeof list>) =>
    cs.map((c) => `${c.itemId}:${c.promptKind}`).sort();

  it("asks a word in the translate, match and typing kinds, and a gap-tested item in gap and typing, once each", () => {
    assert.deepEqual(keys(list()), [
      "g1:gap",
      "g1:typing",
      "w1:matchToBase",
      "w1:matchToTarget",
      "w1:toBase",
      "w1:toTarget",
      "w1:typing",
      "w2:gap",
      "w2:matchToBase",
      "w2:matchToTarget",
      "w2:toBase",
      "w2:toTarget",
      "w2:typing",
    ]);
  });

  it("reads an unseen challenge's seed, with no answers", () => {
    assert.deepEqual(
      list().find((c) => c.itemId === "w2" && c.promptKind === "gap"),
      { itemId: "w2", promptKind: "gap", rating: 1600, answers: 0 },
    );
  });

  it("reads a stored rating over the seed", () => {
    const stored = {
      itemId: "w1",
      promptKind: "toBase",
      rating: 950,
      answers: 7,
    } as const;

    assert.deepEqual(
      list([stored]).find(
        (c) => c.itemId === "w1" && c.promptKind === "toBase",
      ),
      stored,
    );
  });

  it("leaves out stored rows of items no longer askable", () => {
    const retired = {
      itemId: "old",
      promptKind: "toBase",
      rating: 999,
      answers: 3,
    } as const;

    assert.ok(!list([retired]).some((c) => c.itemId === "old"));
  });
});
