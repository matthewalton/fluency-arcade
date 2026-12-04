/**
 * Unit tests for the versus referee's match rules (ADR 0012): hearts left,
 * who won and who forfeited, worked out from a room's rounds.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { forfeitOf, heartsOf, winnerOf } from "./versusRules.ts";

const stayed = { p1Left: false, p2Left: false };

describe("heartsOf", () => {
  it("breaks one heart of the other seat for each round won", () => {
    assert.deepEqual(
      heartsOf([{ winner: "p1" }, { winner: null }, { winner: "p1" }]),
      { p1: 3, p2: 1 },
    );
  });
});

describe("winnerOf", () => {
  it("is nobody while both players have hearts and stay", () => {
    assert.equal(winnerOf(stayed, { p1: 1, p2: 2 }), null);
  });

  it("is the last player with hearts", () => {
    assert.equal(winnerOf(stayed, { p1: 0, p2: 2 }), "p2");
  });

  it("is the player who stayed when the other left mid-match", () => {
    assert.equal(
      winnerOf({ p1Left: true, p2Left: false }, { p1: 3, p2: 1 }),
      "p2",
    );
  });
});

describe("forfeitOf", () => {
  it("is the seat that left before the match was won", () => {
    assert.equal(
      forfeitOf({ p1Left: false, p2Left: true }, { p1: 2, p2: 2 }),
      "p2",
    );
  });

  it("is nobody when the leaver left after the match was won", () => {
    assert.equal(
      forfeitOf({ p1Left: true, p2Left: false }, { p1: 0, p2: 2 }),
      null,
    );
  });

  it("is nobody when both left", () => {
    assert.equal(
      forfeitOf({ p1Left: true, p2Left: true }, { p1: 2, p2: 2 }),
      null,
    );
  });
});
