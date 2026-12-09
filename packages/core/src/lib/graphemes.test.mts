/**
 * Unit tests for the grapheme split core shares: by grapheme where the engine
 * has `Intl.Segmenter`, by code point where it doesn't (the mobile app's
 * Hermes).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { graphemes } from "./graphemes.ts";

describe("graphemes", () => {
  it("splits by grapheme where Intl.Segmenter exists", () => {
    assert.deepEqual(graphemes("e\u0301té"), ["e\u0301", "t", "é"]);
  });

  it("splits by code point with no Intl.Segmenter, as in Hermes", () => {
    assert.deepEqual(graphemes("한국어", null), ["한", "국", "어"]);
    assert.deepEqual(graphemes("妹妹", null), ["妹", "妹"]);
    assert.deepEqual(graphemes("café", null), ["c", "a", "f", "é"]);
    assert.deepEqual(graphemes("e\u0301", null), ["e", "\u0301"]);
  });
});
