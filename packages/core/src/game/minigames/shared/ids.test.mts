/**
 * Unit tests for the prompt kinds a duel of each minigame asks.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { promptKindsOf } from "./ids.ts";

describe("promptKindsOf", () => {
  it("asks Word Strike's one direction only", () => {
    assert.deepEqual(promptKindsOf("word-strike", "toBase"), ["toBase"]);
    assert.deepEqual(promptKindsOf("word-strike", "toTarget"), ["toTarget"]);
  });

  it("asks every kind a minigame with no direction of its own may ask", () => {
    assert.deepEqual(promptKindsOf("multiple-choice", "toBase"), [
      "toTarget",
      "toBase",
    ]);
    assert.deepEqual(promptKindsOf("matching-pairs", "toTarget"), [
      "matchToTarget",
      "matchToBase",
    ]);
    assert.deepEqual(promptKindsOf("sentence-building", "toTarget"), ["gap"]);
    assert.deepEqual(promptKindsOf("listening", "toTarget"), ["toBase"]);
  });
});
