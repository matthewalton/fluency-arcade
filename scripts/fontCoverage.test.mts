/**
 * Unit tests for the words-font glyph coverage check.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  cssUnicodeRange,
  textsIn,
  uncoveredCharacters,
} from "./fontCoverage.mts";

describe("uncoveredCharacters", () => {
  const jua = ["0020-005F", "0061-007E", "AC00"];
  const fill = ["00E9", "0142"];

  it("is empty when every character is in one of the fonts", () => {
    assert.deepEqual(uncoveredCharacters(["가 ał é"], [jua, fill]), []);
  });

  it("lists each missing character once, in order of first use", () => {
    assert.deepEqual(uncoveredCharacters(["żółw", "ż ñ"], [jua, fill]), [
      "ż",
      "ó",
      "ñ",
    ]);
  });

  it("ignores line breaks and tabs, which draw no glyph", () => {
    assert.deepEqual(uncoveredCharacters(["a\nb\tc"], [jua]), []);
  });

  it("reads a character outside the Basic Multilingual Plane as one", () => {
    assert.deepEqual(uncoveredCharacters(["😀"], [jua]), ["😀"]);
  });
});

describe("textsIn", () => {
  it("collects every string, however deep, and skips other values", () => {
    assert.deepEqual(
      textsIn([{ id: "w1", target: ["żółw"], tier: 1, note: { en: "a" } }]),
      ["w1", "żółw", "a"],
    );
  });
});

describe("cssUnicodeRange", () => {
  it("writes coverage ranges as a CSS unicode-range", () => {
    assert.equal(cssUnicodeRange(["0060", "00A1-0132"]), "U+0060, U+00A1-0132");
  });
});
