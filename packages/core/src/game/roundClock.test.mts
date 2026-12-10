/**
 * Unit tests for a solo duel's clock rules: how much of the fuse is lit and
 * how long an outcome holds on screen.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FUSE_SEGMENTS, RULES } from "../config/game.ts";
import { fuseLitAt, fuseSegmentOn, holdMs } from "./roundClock.ts";
import type { Outcome } from "./types.ts";

const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  loser: "rival",
  reason: "correct",
  points: 10,
  stageCleared: false,
  comeback: false,
  gameOver: false,
  ...over,
});

describe("fuseLitAt", () => {
  it("is every segment as the round starts", () => {
    assert.equal(fuseLitAt(8000, 8000), FUSE_SEGMENTS);
  });

  it("keeps a segment lit until its share of the time is gone", () => {
    assert.equal(fuseLitAt(4001, 8000), FUSE_SEGMENTS / 2 + 1);
    assert.equal(fuseLitAt(4000, 8000), FUSE_SEGMENTS / 2);
    assert.equal(fuseLitAt(1, 8000), 1);
  });

  it("is none once the time is up or past", () => {
    assert.equal(fuseLitAt(0, 8000), 0);
    assert.equal(fuseLitAt(-30, 8000), 0);
  });
});

describe("fuseSegmentOn", () => {
  const onAt = (lit: number) =>
    Array.from({ length: FUSE_SEGMENTS }, (_, i) => i).filter((i) =>
      fuseSegmentOn(i, lit),
    );

  it("keeps the middle pair lit with one segment left", () => {
    assert.deepEqual(onAt(1), [9, 10]);
  });

  it("lights nothing once the time is up", () => {
    assert.deepEqual(onAt(0), []);
  });

  it("shows every lit count rounded up to even, centred and unbroken", () => {
    for (let lit = 1; lit <= FUSE_SEGMENTS; lit++) {
      const on = onAt(lit);
      const count = Math.ceil(lit / 2) * 2;

      assert.equal(on.length, count, `lit ${lit}`);
      assert.equal(on[0], (FUSE_SEGMENTS - count) / 2, `lit ${lit}`);
      assert.equal(on.at(-1), (FUSE_SEGMENTS + count) / 2 - 1, `lit ${lit}`);
    }
  });
});

describe("holdMs", () => {
  it("holds a right answer for the hit pause", () => {
    assert.equal(holdMs(outcome(), false), RULES.hitPauseMs);
  });

  it("holds a cleared stage for the stage band", () => {
    assert.equal(
      holdMs(outcome({ stageCleared: true }), false),
      RULES.stageClearMs,
    );
  });

  it("holds a wrong answer or a timeout long enough to read the answer", () => {
    assert.equal(holdMs(outcome({ reason: "wrong" }), false), RULES.revealMs);
    assert.equal(holdMs(outcome({ reason: "timeout" }), false), RULES.revealMs);
  });

  it("reveals nothing for a wrong pair on a Matching pairs board, but does when its fuse runs out", () => {
    assert.equal(holdMs(outcome({ reason: "wrong" }), true), RULES.hitPauseMs);
    assert.equal(holdMs(outcome({ reason: "timeout" }), true), RULES.revealMs);
  });
});
