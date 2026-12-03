/**
 * Unit tests for the versus band: who struck first, nobody right, or this
 * player out of the round.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fill, strings } from "../i18n/strings.ts";
import type { Outcome } from "./types.ts";
import { versusBand } from "./versusBand.ts";

const outcome = (o: Pick<Outcome, "loser" | "reason">): Outcome => ({
  ...o,
  points: 0,
  stageCleared: false,
  comeback: false,
  gameOver: false,
});
const rival = "PLAYER 2";
const resolving = (o: Pick<Outcome, "loser" | "reason">) =>
  versusBand({
    phase: "resolving",
    outcome: outcome(o),
    out: false,
    rivalName: rival,
  });

describe("versusBand", () => {
  it("cheers when this player struck first", () => {
    assert.deepEqual(resolving({ loser: "rival", reason: "correct" }), {
      tone: "right",
      label: fill(strings.versus.youFirst, { rival }),
      word: "cheer",
    });
  });

  it("names the rival when they struck first, with the answer", () => {
    assert.deepEqual(resolving({ loser: "you", reason: "correct" }), {
      tone: "wrong",
      label: fill(strings.versus.rivalFirst, { rival }),
      word: "reveal",
    });
  });

  it("says nobody was right, both wrong or both too slow, with the answer", () => {
    assert.deepEqual(resolving({ loser: null, reason: "wrong" }), {
      tone: "none",
      label: strings.versus.bothWrong,
      word: "reveal",
    });
    assert.deepEqual(resolving({ loser: null, reason: "timeout" }), {
      tone: "none",
      label: strings.versus.bothSlow,
      word: "reveal",
    });
  });

  it("shows the locked line while this player is out of an open round", () => {
    assert.deepEqual(
      versusBand({
        phase: "playing",
        outcome: null,
        out: true,
        rivalName: rival,
      }),
      { tone: "out", label: strings.versus.lockedOut, word: null },
    );
  });

  it("shows nothing while the round is open and this player is still in", () => {
    assert.equal(
      versusBand({
        phase: "playing",
        outcome: null,
        out: false,
        rivalName: rival,
      }),
      null,
    );
  });
});

describe("versusBand on a Matching pairs board", () => {
  const onBoard = (o: Pick<Outcome, "loser" | "reason">) =>
    versusBand({
      phase: "resolving",
      outcome: outcome(o),
      out: false,
      rivalName: rival,
      board: true,
    });

  it("cheers when this player cleared the board first", () => {
    assert.deepEqual(onBoard({ loser: "rival", reason: "correct" }), {
      tone: "right",
      label: fill(strings.versus.youFirst, { rival }),
      word: "cheer",
    });
  });

  it("names the rival when they cleared it first, with no single answer to show", () => {
    assert.deepEqual(onBoard({ loser: "you", reason: "correct" }), {
      tone: "wrong",
      label: fill(strings.versus.rivalCleared, { rival }),
      word: null,
    });
  });

  it("says TIME UP when nobody cleared it, both locked out or the fuse ran out", () => {
    for (const reason of ["wrong", "timeout"] as const) {
      assert.deepEqual(onBoard({ loser: null, reason }), {
        tone: "none",
        label: strings.timeUp,
        word: null,
      });
    }
  });
});
