/**
 * Unit tests for reading the settings the device remembers: the chosen
 * language pack and the difficulty.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseSettings } from "./storedSettings.ts";

describe("parseSettings", () => {
  it("has no language and Normal on a first launch", () => {
    assert.deepEqual(parseSettings(null, null), {
      packId: null,
      difficulty: "normal",
    });
  });

  it("keeps a remembered language and difficulty", () => {
    assert.deepEqual(parseSettings("es-en", "hard"), {
      packId: "es-en",
      difficulty: "hard",
    });
  });

  it("asks for the language again when the remembered one is unknown or can't be chosen", () => {
    assert.equal(parseSettings("xx-en", "easy").packId, null);
    // A hidden pack (ADR 0023).
    assert.equal(parseSettings("en-ko", "easy").packId, null);
  });

  it("falls back to Normal for a difficulty it doesn't know", () => {
    assert.equal(parseSettings("es-en", "brutal").difficulty, "normal");
  });
});
