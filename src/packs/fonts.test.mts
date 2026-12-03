/**
 * Unit tests for a pack font's CSS stack and its size-adjusted local fallback.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fallbackFaceCss, fontStack } from "./index.ts";

const face = {
  local: "Arial",
  sizeAdjust: "118.21%",
  ascentOverride: "67.67%",
  descentOverride: "16.92%",
  lineGapOverride: "21.15%",
};
const withFace = {
  family: "Round",
  google: "Round",
  fallback: "sans-serif",
  fallbackFace: face,
};
const plain = { family: "Round", fallback: "sans-serif" };

describe("fontStack", () => {
  it("puts the resized fallback between the font and the generic fallback", () => {
    assert.equal(fontStack(withFace), '"Round", "Round Fallback", sans-serif');
  });

  it("is the font then the generic fallback without one", () => {
    assert.equal(fontStack(plain), '"Round", sans-serif');
  });
});

describe("fallbackFaceCss", () => {
  it("declares the fallback family the stack names, over the local font, with every descriptor", () => {
    const css = fallbackFaceCss(withFace);

    assert.ok(css);
    assert.match(css, /^@font-face\{/);
    assert.match(css, /font-family:"Round Fallback"/);
    assert.match(css, /src:local\("Arial"\)/);
    assert.match(css, /size-adjust:118\.21%/);
    assert.match(css, /ascent-override:67\.67%/);
    assert.match(css, /descent-override:16\.92%/);
    assert.match(css, /line-gap-override:21\.15%/);
  });

  it("is null for a font without a fallback face", () => {
    assert.equal(fallbackFaceCss(plain), null);
  });
});
