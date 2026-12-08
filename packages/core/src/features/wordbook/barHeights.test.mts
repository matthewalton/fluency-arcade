/**
 * Unit tests for PROGRESS's bar heights (#599): SOLID ITEMS from zero, RIGHT
 * ANSWERS from a floor under the lowest week, as board Wb52Progress draws them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { countHeights, shareHeights } from "./barHeights.ts";

describe("countHeights", () => {
  it("draws each count as a share of the largest", () => {
    assert.deepEqual(countHeights([0, 5, 10]), [0, 0.5, 1]);
  });

  it("draws nothing when every count is 0", () => {
    assert.deepEqual(countHeights([0, 0]), [0, 0]);
  });
});

describe("shareHeights", () => {
  it("draws percents from 10 points under the lowest, rounded down to tens", () => {
    // Lowest 72: floor 60; the highest 81 fills the chart.
    assert.deepEqual(shareHeights([72, 81]), [12 / 21, 1]);
  });

  it("never floors below 0, and leaves a week with no answers empty", () => {
    assert.deepEqual(shareHeights([5, null, 50]), [0.1, 0, 1]);
  });

  it("draws nothing with no answers at all", () => {
    assert.deepEqual(shareHeights([null, null]), [0, 0]);
  });
});
