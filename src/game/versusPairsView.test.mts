/**
 * Unit tests for how a versus Matching pairs board shows in one browser:
 * each tile's state and where it sits.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pairTileState, shownTiles } from "./versusPairsView.ts";

const tile = (key: string, side: "word" | "meaning") => ({
  key,
  side,
  text: { text: key, lang: "en", dir: "ltr" as const },
});
const tiles = [
  tile("a", "word"),
  tile("B", "meaning"),
  tile("b", "word"),
  tile("A", "meaning"),
];
const board = {
  own: [] as string[],
  seenOwn: [] as string[],
  sent: [] as [string, string][],
  flying: [] as [string, string][],
  out: false,
  ended: false,
};

describe("pairTileState", () => {
  it("leaves a tile free while nothing has happened to it", () => {
    assert.equal(pairTileState(board, "a"), "free");
  });

  it("holds a sent pair's tiles while the server judges it", () => {
    assert.equal(
      pairTileState(
        { ...board, sent: [["a", "A"]], flying: [["a", "A"]] },
        "A",
      ),
      "waiting",
    );
  });

  it("shows a pair the server locked in leaving, or as a gap if it was locked in before this board showed", () => {
    const locked = {
      ...board,
      sent: [["a", "A"]] as [string, string][],
      own: ["a", "A"],
    };

    assert.equal(pairTileState(locked, "a"), "right");
    assert.equal(
      pairTileState({ ...locked, seenOwn: ["a", "A"] }, "a"),
      "gone",
    );
  });

  it("marks the wrong pair once the seat is out, and the rest of the board dead", () => {
    const out = {
      ...board,
      sent: [["a", "B"]] as [string, string][],
      out: true,
    };

    assert.equal(pairTileState(out, "B"), "wrong");
    assert.equal(pairTileState(out, "b"), "dead");
  });

  it("greys what is left when the board ends, keeping locked pairs gone", () => {
    const ended = {
      ...board,
      own: ["a", "A"],
      seenOwn: ["a", "A"],
      ended: true,
    };

    assert.equal(pairTileState(ended, "b"), "dead");
    assert.equal(pairTileState(ended, "a"), "gone");
  });
});

describe("pairTileState after a send that never reached the server", () => {
  it("frees the pair's tiles to be picked again", () => {
    assert.equal(pairTileState({ ...board, sent: [["a", "A"]] }, "A"), "free");
  });
});

describe("shownTiles", () => {
  it("keeps the board's places while it is on", () => {
    assert.deepEqual(shownTiles(tiles, undefined), tiles);
  });

  it("shows the board's pairs side by side once its result is in, word then meaning", () => {
    assert.deepEqual(
      shownTiles(tiles, [
        ["a", "A"],
        ["b", "B"],
      ]).map((t) => t.key),
      ["a", "A", "b", "B"],
    );
  });
});
