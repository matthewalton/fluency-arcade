/**
 * Unit tests for the Elo step every rating uses (Versus rating, #398).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { eloAfter } from "./elo.ts";

describe("eloAfter", () => {
  it("moves even players by half of K", () => {
    assert.equal(eloAfter(1200, 1200, 1, 32), 1216);
    assert.equal(eloAfter(1200, 1200, 0, 32), 1184);
  });

  it("leaves even players level on a tie", () => {
    assert.equal(eloAfter(1200, 1200, 0.5, 32), 1200);
  });

  it("moves an upset further than an expected win", () => {
    // Expected score of 1400 against 1200 is 0.7597.
    assert.equal(eloAfter(1400, 1200, 1, 16), 1404);
    assert.equal(eloAfter(1200, 1400, 1, 16), 1212);
    assert.equal(eloAfter(1200, 1400, 0.5, 32), 1208);
  });
});
