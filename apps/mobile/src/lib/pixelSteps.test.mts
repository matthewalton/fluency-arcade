/**
 * Unit tests for the stepped motion of the app's pixel art.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { heldRange, stepRange } from "./pixelSteps.ts";

/** The value a stepped range gives at `p`, read the way Animated's interpolation does (the first matching segment). */
function at(range: ReturnType<typeof heldRange>, p: number): number {
  const { inputRange, outputRange } = range;

  for (let i = 1; i < inputRange.length; i++) {
    if (p <= inputRange[i]) {
      const [a, b] = [inputRange[i - 1], inputRange[i]];
      const t = b === a ? 0 : (p - a) / (b - a);

      return outputRange[i - 1] + t * (outputRange[i] - outputRange[i - 1]);
    }
  }

  return outputRange[outputRange.length - 1];
}

describe("stepRange", () => {
  const walk = stepRange(4, 200, 0);

  it("holds each step until the next, never easing between them", () => {
    assert.equal(at(walk, 0), 200);
    assert.equal(at(walk, 0.1), 200);
    assert.equal(at(walk, 0.3), 150);
    assert.equal(at(walk, 0.74), 100);
  });

  it("holds its last step to the end, so a sheet's frames never run past the last", () => {
    assert.equal(at(walk, 1), 50);
  });

  it("only ever moves forward through its input, as Animated asks", () => {
    const { inputRange } = walk;

    assert.ok(inputRange.every((x, i) => i === 0 || x >= inputRange[i - 1]));
  });

  it("steps a sprite sheet's frames one frame width at a time", () => {
    const frames = stepRange(4, 0, -4 * 64);

    assert.equal(at(frames, 0.2), 0);
    assert.equal(at(frames, 0.3), -64);
    assert.equal(at(frames, 0.9), -192);
  });
});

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
