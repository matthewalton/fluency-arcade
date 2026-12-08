/**
 * Unit tests for how the app draws a Wordbies run: the stepped walk and
 * sprite frames, how high a word tag sits in a scene the keyboard has made
 * short, and the app going to the background pausing the run.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ART,
  runPauseAction,
  stepRange,
  TAG_BASE,
  TAG_LIFT,
  tagBottom,
  walkSteps,
} from "./wordbiesLayout.ts";

/** The value a stepped range gives at `p`, read the way Animated's interpolation does (the first matching segment). */
function at(range: ReturnType<typeof stepRange>, p: number): number {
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

describe("walkSteps", () => {
  it("takes one step a walk frame", () => {
    assert.equal(walkSteps(14_000), 88);
    assert.equal(walkSteps(6_000), 38);
  });
});

describe("tagBottom", () => {
  const tall = 400;

  it("sits just above its Wordbie at level 0", () => {
    assert.equal(tagBottom(0, tall), TAG_BASE);
    assert.equal(TAG_BASE, 40 * ART + 6);
  });

  it("steps a tag height higher each level while the scene has room", () => {
    assert.equal(tagBottom(2, tall), TAG_BASE + 2 * TAG_LIFT);
  });

  it("steps as far down over its Wordbie when the keyboard has left no room above", () => {
    const short = TAG_BASE + TAG_LIFT;

    assert.equal(tagBottom(1, short), TAG_BASE - TAG_LIFT);
  });
});

describe("runPauseAction", () => {
  it("pauses the run when the app leaves the screen", () => {
    assert.deepEqual(runPauseAction("background", 5), {
      type: "pause",
      at: 5,
    });
    assert.deepEqual(runPauseAction("inactive", 5), { type: "pause", at: 5 });
  });

  it("resumes it when the app is back", () => {
    assert.deepEqual(runPauseAction("active", 9), { type: "resume", at: 9 });
  });
});
