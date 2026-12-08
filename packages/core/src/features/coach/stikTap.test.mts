/**
 * Unit tests for the reaction a tap on Stik plays, in both apps.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { tapReaction } from "./stikTap.ts";

describe("tapReaction", () => {
  // Spread over the whole range a random number can take.
  const draws = [0, 0.2, 0.4, 0.6, 0.8, 0.999];

  it("never plays the same reaction twice in a row", () => {
    for (const last of [
      "wave",
      "cheer",
      "right",
      "shrug",
      "dizzy",
      "miss",
    ] as const) {
      for (const draw of draws) {
        assert.notEqual(
          tapReaction(last, () => draw),
          last,
        );
      }
    }
  });

  it("can pick any of the other reactions", () => {
    const picks = new Set(draws.map((draw) => tapReaction("wave", () => draw)));

    assert.deepEqual([...picks].toSorted(), [
      "cheer",
      "dizzy",
      "miss",
      "right",
      "shrug",
    ]);
  });

  it("picks from all six reactions on the first tap", () => {
    const picks = new Set(draws.map((draw) => tapReaction(null, () => draw)));

    assert.equal(picks.size, 6);
  });
});
