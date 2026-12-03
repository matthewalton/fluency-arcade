/**
 * Unit tests for a pack font's CSS stack and its size-adjusted local fallbacks.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fallbackFaceCss, fontStack } from "./index.ts";

const latin = {
  local: ["Arial"],
  sizeAdjust: "118.21%",
  ascentOverride: "67.67%",
  descentOverride: "16.92%",
  lineGapOverride: "21.15%",
};
const hangul = {
  local: ["Apple SD Gothic Neo", "Malgun Gothic"],
  unicodeRange: "U+1100-11FF, U+3130-318F, U+AC00-D7AF",
  sizeAdjust: "94.13%",
  ascentOverride: "84.99%",
  descentOverride: "21.25%",
  lineGapOverride: "26.56%",
};
const withFaces = {
  family: "Round",
  google: "Round",
  fallback: "sans-serif",
  fallbackFaces: [latin, hangul],
};
const plain = { family: "Round", fallback: "sans-serif" };

describe("fontStack", () => {
  it("puts the fill font after the font, then the resized fallbacks, then the generic fallback", () => {
    assert.equal(
      fontStack(withFaces),
      '"Round", var(--font-fill), "Round Fallback", sans-serif',
    );
  });

  it("leaves out the resized fallbacks without any", () => {
    assert.equal(fontStack(plain), '"Round", var(--font-fill), sans-serif');
  });
});

describe("fallbackFaceCss", () => {
  it("declares one face per fallback under the family the stack names, with every descriptor", () => {
    const css = fallbackFaceCss(withFaces);

    assert.ok(css);
    assert.equal(css.match(/@font-face\{/g)?.length, 2);
    assert.equal(css.match(/font-family:"Round Fallback"/g)?.length, 2);
    assert.match(css, /src:local\("Arial"\);/);
    assert.match(css, /size-adjust:118\.21%/);
    assert.match(css, /ascent-override:67\.67%/);
    assert.match(css, /descent-override:16\.92%/);
    assert.match(css, /line-gap-override:21\.15%/);
  });

  it("tries each local font in turn and limits a face to its unicode range", () => {
    const css = fallbackFaceCss(withFaces);

    assert.match(
      css ?? "",
      /src:local\("Apple SD Gothic Neo"\),local\("Malgun Gothic"\);unicode-range:U\+1100-11FF, U\+3130-318F, U\+AC00-D7AF;/,
    );
  });

  it("gives the latin face no unicode range, so it is the last resort for every character", () => {
    const first = fallbackFaceCss(withFaces)?.split("}")[0] ?? "";

    assert.doesNotMatch(first, /unicode-range/);
  });

  it("is null for a font without fallback faces", () => {
    assert.equal(fallbackFaceCss(plain), null);
  });
});
