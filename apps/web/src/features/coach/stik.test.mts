/**
 * Unit tests for how Stik reacts to a solo duel's moments.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Outcome } from "@fluency-arcade/core/game/types";

import { type StikMoment, stikReaction, tapReaction } from "./stik.ts";

const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  loser: "rival",
  reason: "correct",
  points: 10,
  stageCleared: false,
  comeback: false,
  gameOver: false,
  ...over,
});

const moment = (over: Partial<StikMoment> = {}): StikMoment => ({
  phase: "playing",
  outcome: null,
  combo: 0,
  hearts: { you: 3, rival: 3 },
  round: {},
  ...over,
});

const fullFuse = 20;

describe("stikReaction", () => {
  it("waves through the countdown", () => {
    assert.equal(
      stikReaction(moment({ phase: "countdown" }), fullFuse).pose,
      "wave",
    );
  });

  it("idles on the ready screen, between reactions and at game over", () => {
    assert.equal(
      stikReaction(moment({ phase: "idle" }), fullFuse).pose,
      "idle",
    );
    assert.equal(stikReaction(moment(), fullFuse).pose, "idle");
    assert.equal(
      stikReaction(
        moment({ phase: "gameOver", outcome: outcome({ gameOver: true }) }),
        fullFuse,
      ).pose,
      "idle",
    );
  });

  it("is happy for a right answer, for the hit pause", () => {
    assert.deepEqual(
      stikReaction(
        moment({ phase: "resolving", outcome: outcome(), combo: 1 }),
        fullFuse,
      ),
      { pose: "right", reactMs: 650 },
    );
  });

  it("winces at a wrong answer, for the reveal", () => {
    assert.deepEqual(
      stikReaction(
        moment({
          phase: "resolving",
          outcome: outcome({ loser: "you", reason: "wrong", points: 0 }),
          hearts: { you: 2, rival: 3 },
        }),
        fullFuse,
      ),
      { pose: "miss", reactMs: 1500 },
    );
  });

  it("winces at a wrong pair for the hit pause, as a board has no reveal", () => {
    assert.deepEqual(
      stikReaction(
        moment({
          outcome: outcome({ loser: "you", reason: "wrong", points: 0 }),
          hearts: { you: 2, rival: 3 },
          round: {
            board: { id: "b", pairs: [], tiles: [], locked: [] },
          },
        }),
        fullFuse,
      ),
      { pose: "miss", reactMs: 650 },
    );
  });

  it("shrugs when the time runs out, for the reveal", () => {
    assert.deepEqual(
      stikReaction(
        moment({
          phase: "resolving",
          outcome: outcome({ loser: "you", reason: "timeout", points: 0 }),
          hearts: { you: 2, rival: 3 },
        }),
        0,
      ),
      { pose: "shrug", reactMs: 1500 },
    );
  });

  it("cheers at the combo cap and while it keeps, for the hit pause", () => {
    for (const combo of [5, 6]) {
      assert.deepEqual(
        stikReaction(
          moment({ phase: "resolving", outcome: outcome(), combo }),
          fullFuse,
        ),
        { pose: "cheer", reactMs: 650 },
      );
    }

    assert.equal(
      stikReaction(
        moment({ phase: "resolving", outcome: outcome(), combo: 4 }),
        fullFuse,
      ).pose,
      "right",
    );
  });

  it("cheers at a stage clear, for the STAGE band, over the combo cap", () => {
    assert.deepEqual(
      stikReaction(
        moment({
          phase: "resolving",
          outcome: outcome({ stageCleared: true }),
          combo: 5,
          hearts: { you: 3, rival: 0 },
        }),
        fullFuse,
      ),
      { pose: "cheer", reactMs: 1300 },
    );
  });

  it("goes dizzy when a lost heart leaves you one, over the wrong answer or timeout", () => {
    for (const reason of ["wrong", "timeout"] as const) {
      assert.deepEqual(
        stikReaction(
          moment({
            phase: "resolving",
            outcome: outcome({ loser: "you", reason, points: 0 }),
            hearts: { you: 1, rival: 3 },
          }),
          fullFuse,
        ),
        { pose: "dizzy", reactMs: 1500 },
      );
    }
  });

  it("winces at the last heart lost, not dizzy, as the duel is over", () => {
    assert.equal(
      stikReaction(
        moment({
          phase: "resolving",
          outcome: outcome({
            loser: "you",
            reason: "wrong",
            points: 0,
            gameOver: true,
          }),
          hearts: { you: 0, rival: 3 },
        }),
        fullFuse,
      ).pose,
      "miss",
    );
  });

  it("looks around once a quarter of the fuse is left, until the round ends", () => {
    assert.equal(stikReaction(moment(), 6).pose, "idle");
    assert.equal(stikReaction(moment(), 5).pose, "wait");
    assert.equal(stikReaction(moment(), 1).pose, "wait");
    assert.equal(
      stikReaction(
        moment({
          phase: "resolving",
          outcome: outcome({ loser: "you", reason: "timeout", points: 0 }),
          hearts: { you: 2, rival: 3 },
        }),
        0,
      ).pose,
      "shrug",
    );
  });

  it("reacts to a right pair on a low fuse, then looks around again", () => {
    const board = { id: "b", pairs: [], tiles: [], locked: [] };

    assert.equal(
      stikReaction(moment({ outcome: outcome(), round: { board } }), 3).pose,
      "right",
    );
    assert.equal(stikReaction(moment({ round: { board } }), 3).pose, "wait");
  });
});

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
