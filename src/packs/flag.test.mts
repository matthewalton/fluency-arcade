/**
 * Unit tests for a pack's pixel flag: its rectangles drawn as an SVG path,
 * and the schema keeping every rectangle on the 24 × 16 grid.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { flagPath } from "./flag.ts";
import { packMetaSchema } from "./schema.ts";

describe("flagPath", () => {
  it("draws each rectangle as one closed sub-path", () => {
    assert.equal(
      flagPath([
        [0, 0, 24, 8],
        [5, 6, 4, 1],
      ]),
      "M0 0h24v8h-24zM5 6h4v1h-4z",
    );
  });
});

describe("packMetaSchema flag", () => {
  const language = {
    code: "xx",
    name: "Test",
    nativeName: "Test",
    dir: "ltr",
    script: "latin",
  };
  const meta = {
    id: "xx-en",
    target: language,
    base: { ...language, code: "en" },
    fonts: { words: { family: "Round", fallback: "sans-serif" } },
  };
  const withRect = (rect: number[]) => ({
    ...meta,
    flag: [{ fill: "#E0284A", rects: [rect] }],
  });

  it("accepts a rectangle that fills the grid", () => {
    assert.ok(packMetaSchema.safeParse(withRect([0, 0, 24, 16])).success);
  });

  it("rejects a rectangle past the grid's right or bottom edge", () => {
    assert.ok(!packMetaSchema.safeParse(withRect([20, 0, 5, 1])).success);
    assert.ok(!packMetaSchema.safeParse(withRect([0, 15, 1, 2])).success);
  });

  it("rejects an empty or negative rectangle", () => {
    assert.ok(!packMetaSchema.safeParse(withRect([0, 0, 0, 1])).success);
    assert.ok(!packMetaSchema.safeParse(withRect([-1, 0, 2, 1])).success);
  });

  it("rejects a meta with no flag", () => {
    assert.ok(!packMetaSchema.safeParse(meta).success);
  });
});
