/**
 * Unit tests for picking a tile on a Matching pairs board.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pickTile } from "./pickTile.ts";

describe("picking a tile", () => {
  it("picks a first tile", () => {
    assert.deepEqual(pickTile(null, "w1", "word"), {
      kind: "pick",
      picked: { id: "w1:word", itemId: "w1", side: "word" },
    });
  });

  const word = { id: "w1:word", itemId: "w1", side: "word" } as const;
  const meaning = { id: "w2:meaning", itemId: "w2", side: "meaning" } as const;

  it("drops the pick when the picked tile is clicked again", () => {
    assert.deepEqual(pickTile(word, "w1", "word"), {
      kind: "pick",
      picked: null,
    });
  });

  it("moves the pick to another tile on the same side", () => {
    assert.deepEqual(pickTile(word, "w3", "word"), {
      kind: "pick",
      picked: { id: "w3:word", itemId: "w3", side: "word" },
    });
  });

  it("pairs a word picked first with a meaning", () => {
    assert.deepEqual(pickTile(word, "w2", "meaning"), {
      kind: "pair",
      wordItem: "w1",
      meaningItem: "w2",
    });
  });

  it("pairs a meaning picked first with a word", () => {
    assert.deepEqual(pickTile(meaning, "w1", "word"), {
      kind: "pair",
      wordItem: "w1",
      meaningItem: "w2",
    });
  });
});
