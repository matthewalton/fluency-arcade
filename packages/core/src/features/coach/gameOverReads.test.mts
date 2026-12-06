/**
 * Unit tests for the game over reads as the mobile app receives them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isGameOverReads } from "./gameOverReads.ts";

describe("isGameOverReads", () => {
  it("takes an account's totals and notes, and a guest's notes with no totals", () => {
    assert.equal(
      isGameOverReads({
        totals: { "gato.cat": 3 },
        notes: { "gato.cat": "n" },
      }),
      true,
    );
    assert.equal(isGameOverReads({ totals: null, notes: {} }), true);
  });

  it("refuses anything else a server could answer", () => {
    for (const answer of [
      null,
      "reads",
      [],
      {},
      { totals: {} },
      { notes: {} },
      { totals: { "gato.cat": "3" }, notes: {} },
      { totals: {}, notes: { "gato.cat": 3 } },
      { totals: [], notes: {} },
      { totals: {}, notes: null },
    ]) {
      assert.equal(isGameOverReads(answer), false, JSON.stringify(answer));
    }
  });
});
