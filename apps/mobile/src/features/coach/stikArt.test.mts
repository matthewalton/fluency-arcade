/**
 * Unit tests for how the app draws Stik's poses.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { heldRange } from "./stikArt.ts";

describe("heldRange", () => {
  it("holds each value for an equal share of the loop, with no easing between", () => {
    assert.deepEqual(heldRange([5, -6, 0]), {
      inputRange: [0, 1 / 3, 1 / 3, 2 / 3, 2 / 3, 1],
      outputRange: [5, 5, -6, -6, 0, 0],
    });
  });

  it("holds a single value the whole loop", () => {
    assert.deepEqual(heldRange([2]), {
      inputRange: [0, 1],
      outputRange: [2, 2],
    });
  });
});
