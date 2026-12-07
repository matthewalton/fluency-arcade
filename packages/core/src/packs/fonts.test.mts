/**
 * Unit tests for the words font's CSS stack.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fontStack, nativeNameFontStack } from "./index.ts";

describe("fontStack", () => {
  it("puts the fill font first, then the words font, then the pack's system fonts, then the generic fallback", () => {
    assert.equal(
      fontStack(["Hiragino Sans W6", "Meiryo Bold"]),
      'var(--font-fill), var(--font-words-face), "Hiragino Sans W6", "Meiryo Bold", sans-serif',
    );
  });

  it("goes straight to the generic fallback when the pack names no system fonts", () => {
    assert.equal(
      fontStack(undefined),
      "var(--font-fill), var(--font-words-face), sans-serif",
    );
  });
});

describe("nativeNameFontStack", () => {
  it("uses only the pack's system fonts, then the generic fallback, so the words font's slices for that script are never fetched", () => {
    assert.equal(
      nativeNameFontStack(["Apple SD Gothic Neo", "Malgun Gothic"]),
      '"Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
    );
  });

  it("keeps the words font when the pack names no system fonts", () => {
    assert.equal(nativeNameFontStack(undefined), fontStack(undefined));
  });
});
