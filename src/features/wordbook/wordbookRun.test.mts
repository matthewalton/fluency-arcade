/**
 * Unit tests for an item's runs, read from its round log.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { missRun, rightRun } from "./wordbookRun.ts";

describe("missRun", () => {
  it("counts the misses in a row ending at the latest answer, too slow included", () => {
    assert.equal(missRun(["wrong", "timeout", "wrong", "correct", "wrong"]), 3);
  });

  it("is reset to 0 by a right answer", () => {
    assert.equal(missRun(["correct", "wrong", "wrong", "wrong"]), 0);
  });

  it("counts every round when there was never a right answer, and is 0 with no history", () => {
    assert.equal(missRun(["timeout", "wrong"]), 2);
    assert.equal(missRun([]), 0);
  });
});

describe("rightRun", () => {
  it("counts the right answers in a row ending at the latest answer", () => {
    assert.equal(rightRun(["correct", "correct", "timeout", "correct"]), 2);
    assert.equal(rightRun(["wrong", "correct"]), 0);
    assert.equal(rightRun(["correct"]), 1);
  });
});
