/**
 * Unit tests for what the Wordbook remembers per language.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { NO_FILTERS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import { parseMemory } from "./wordbookMemory.ts";

describe("parseMemory", () => {
  it("restores the search and filters", () => {
    assert.deepEqual(
      parseMemory(JSON.stringify({ text: "ca", game: "gap", tier: 2 }), [1, 2]),
      { ...NO_FILTERS, text: "ca", game: "gap", tier: 2 },
    );
  });

  it("drops what an old tab stored that the Wordbook no longer has", () => {
    assert.deepEqual(
      parseMemory(
        JSON.stringify({
          text: "",
          game: "typing",
          when: "7",
          run: "3",
          order: "most",
        }),
        [1, 2],
      ),
      { ...NO_FILTERS, game: "typing" },
    );
  });

  it("drops a tier the pack doesn't have", () => {
    assert.equal(parseMemory(JSON.stringify({ tier: 9 }), [1, 2]).tier, "all");
  });

  it("starts fresh on nothing stored or something unreadable", () => {
    assert.deepEqual(parseMemory(null, [1]), NO_FILTERS);
    assert.deepEqual(parseMemory("{oops", [1]), NO_FILTERS);
    assert.deepEqual(parseMemory("3", [1]), NO_FILTERS);
  });
});
