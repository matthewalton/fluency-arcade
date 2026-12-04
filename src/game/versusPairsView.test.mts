/**
 * Unit tests for how a shared versus Matching pairs board shows in one
 * browser: each tile's state.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lockoutPips, pairTileState, wrongPair } from "./versusPairsView.ts";

const board = {
  mine: [] as string[],
  theirs: [] as string[],
  sent: [] as [string, string][],
  flying: [] as [string, string][],
  lockedOut: false,
  ended: false,
};

describe("pairTileState", () => {
  it("leaves a tile free while nothing has happened to it", () => {
    assert.equal(pairTileState(board, "a"), "free");
  });

  it("holds a sent pair's tiles while the server judges it", () => {
    const sent = {
      ...board,
      sent: [["a", "A"]],
      flying: [["a", "A"]],
    } as const;

    assert.equal(pairTileState(sent, "a"), "waiting");
    assert.equal(pairTileState(sent, "A"), "waiting");
    assert.equal(pairTileState(sent, "b"), "free");
  });

  it("shows a claimed pair in its claimer's colour, for both players, blocked", () => {
    const claimed = { ...board, mine: ["a", "A"], theirs: ["b", "B"] };

    assert.equal(pairTileState(claimed, "a"), "mine");
    assert.equal(pairTileState(claimed, "B"), "theirs");
  });

  it("turns a tile the rival claimed first the rival's, even mid-send (a lost race)", () => {
    const race = {
      ...board,
      theirs: ["a", "A"],
      sent: [["a", "B"]],
      flying: [["a", "B"]],
    } as const;

    assert.equal(pairTileState(race, "a"), "theirs");
  });

  it("shakes the wrong pair and dims the free tiles while this player is locked out", () => {
    const wrong = {
      ...board,
      mine: ["c", "C"],
      sent: [
        ["c", "C"],
        ["a", "B"],
      ],
      lockedOut: true,
    } as const;

    assert.equal(pairTileState(wrong, "a"), "wrong");
    assert.equal(pairTileState(wrong, "B"), "wrong");
    assert.equal(pairTileState(wrong, "b"), "dimmed");
    assert.equal(pairTileState(wrong, "c"), "mine");
  });

  it("greys what is left when the board ends, keeping claimed pairs coloured", () => {
    const ended = { ...board, mine: ["a", "A"], ended: true, lockedOut: true };

    assert.equal(pairTileState(ended, "b"), "dead");
    assert.equal(pairTileState(ended, "a"), "mine");
  });

  it("frees the tiles of a send that never reached the server", () => {
    assert.equal(pairTileState({ ...board, sent: [["a", "A"]] }, "a"), "free");
  });
});

describe("wrongPair: the pair that locked this player out", () => {
  it("is the last pair sent with neither tile claimed", () => {
    assert.deepEqual(
      wrongPair({
        ...board,
        mine: ["c", "C"],
        theirs: ["d", "D"],
        sent: [
          ["a", "B"],
          ["b", "C"],
          ["c", "C"],
          ["d", "E"],
        ],
        lockedOut: true,
      }),
      ["a", "B"],
    );
  });

  it("is none while this player isn't locked out", () => {
    assert.equal(wrongPair({ ...board, sent: [["a", "B"]] }), undefined);
  });
});

describe("lockoutPips: the WRONG band's pips still lit", () => {
  it("lights all 3 as the lockout starts and puts them out over its 2 seconds", () => {
    assert.equal(lockoutPips(12_000, 10_000), 3);
    assert.equal(lockoutPips(12_000, 11_000), 2);
    assert.equal(lockoutPips(12_000, 11_900), 1);
  });

  it("lights none once it is over, or with no wrong pair", () => {
    assert.equal(lockoutPips(12_000, 12_000), 0);
    assert.equal(lockoutPips(null, 10_000), 0);
  });
});
