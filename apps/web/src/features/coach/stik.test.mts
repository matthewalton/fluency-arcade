/**
 * Unit tests for which pose Stik takes for a duel's outcome.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Outcome } from "@fluency-arcade/core/game/types";

import { stikPose } from "./stik.ts";

const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  loser: "rival",
  reason: "correct",
  points: 10,
  stageCleared: false,
  comeback: false,
  gameOver: false,
  ...over,
});

describe("stikPose", () => {
  it("idles while no outcome is showing", () => {
    assert.equal(stikPose(null), "idle");
  });

  it("cheers when a rival heart breaks", () => {
    assert.equal(stikPose(outcome()), "right");
    assert.equal(stikPose(outcome({ stageCleared: true })), "right");
  });

  it("winces when one of your hearts breaks, wrong or timed out", () => {
    assert.equal(
      stikPose(outcome({ loser: "you", reason: "wrong", points: 0 })),
      "miss",
    );
    assert.equal(
      stikPose(outcome({ loser: "you", reason: "timeout", points: 0 })),
      "miss",
    );
  });

  it("idles when no heart broke", () => {
    assert.equal(
      stikPose(outcome({ loser: null, reason: "timeout", points: 0 })),
      "idle",
    );
  });
});
