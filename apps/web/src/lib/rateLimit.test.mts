/**
 * Unit tests for the per-kind limit on monitoring reports.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { rateLimit } from "./rateLimit.ts";

describe("rateLimit", () => {
  it("lets up to the limit of one kind through in a window, then drops it", () => {
    const allow = rateLimit(2, 1_000);

    assert.deepEqual(
      [allow("late", 0), allow("late", 10), allow("late", 20)],
      [true, true, false],
    );
  });

  it("counts each kind on its own", () => {
    const allow = rateLimit(1, 1_000);

    allow("late", 0);

    assert.equal(allow("stuck", 0), true);
  });

  it("lets a kind through again once its window has passed", () => {
    const allow = rateLimit(1, 1_000);

    allow("late", 0);

    assert.deepEqual([allow("late", 999), allow("late", 1_000)], [false, true]);
  });
});
