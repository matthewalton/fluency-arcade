/**
 * Unit tests for an account's best Gauntlet run per mode.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bestRuns, isBestRuns } from "./bestRuns.ts";

describe("bestRuns", () => {
  it("is each mode's highest run", () => {
    assert.deepEqual(
      bestRuns([
        { mode: "normal", best: 12 },
        { mode: "ultra", best: 4 },
      ]),
      { normal: 12, ultra: 4 },
    );
  });

  it("is 0 for a mode with no saved run", () => {
    assert.deepEqual(bestRuns([{ mode: "ultra", best: 3 }]), {
      normal: 0,
      ultra: 3,
    });
    assert.deepEqual(bestRuns([]), { normal: 0, ultra: 0 });
  });
});

describe("isBestRuns", () => {
  it("takes a best run per mode", () => {
    assert.equal(isBestRuns({ normal: 12, ultra: 0 }), true);
  });

  it("refuses anything else", () => {
    assert.equal(isBestRuns(null), false);
    assert.equal(isBestRuns({ normal: 12 }), false);
    assert.equal(isBestRuns({ normal: "12", ultra: 0 }), false);
  });
});
