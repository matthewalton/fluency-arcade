/**
 * Unit tests for the Progress page's chart scales (#596): where each axis
 * starts and ends, and each bar's height between them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { barHeights, rightLow, roundUp } from "./chartScale.ts";

describe("roundUp", () => {
  it("is the smallest step at or above the highest value, at least one step", () => {
    assert.equal(roundUp([2.3, null, 4.1], 1), 5);
    assert.equal(roundUp([6, 12, null], 10), 20);
    assert.equal(roundUp([30], 10), 30);
    assert.equal(roundUp([0, null], 10), 10);
    assert.equal(roundUp([null], 1), 1);
  });
});

describe("rightLow", () => {
  it("starts 10 points under the lowest share, in tens, never under 0", () => {
    assert.equal(rightLow([76, null, 81]), 60);
    assert.equal(rightLow([70]), 60);
    assert.equal(rightLow([5, 90]), 0);
    assert.equal(rightLow([null]), 0);
  });
});

describe("barHeights", () => {
  it("places each value between the axis ends, 0 to 1, a missing one at 0", () => {
    assert.deepEqual(barHeights([60, 80, null, 100], 60, 100), [0, 0.5, 0, 1]);
    assert.deepEqual(barHeights([0, 5], 0, 0), [0, 0]);
  });
});
