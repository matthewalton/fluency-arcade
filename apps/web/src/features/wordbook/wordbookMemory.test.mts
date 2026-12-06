/**
 * Unit tests for what the Wordbook remembers per language and tab.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { NO_FILTERS } from "./wordbookFilter.ts";
import { NO_MEMORY, packTiers, parseMemory } from "./wordbookMemory.ts";

const stored = {
  text: "ca",
  game: "gap",
  tier: 2,
  when: "7",
  run: "3",
  order: "slowest",
};
const raw = JSON.stringify(stored);

describe("parseMemory", () => {
  it("restores what MISSED stored", () => {
    assert.deepEqual(parseMemory(raw, "missed", [1, 2]), {
      filters: { text: "ca", game: "gap", tier: 2, when: "7", run: "3" },
      order: "slowest",
    });
  });

  it("ignores When, RUN and ORDER on BEST", () => {
    assert.deepEqual(parseMemory(raw, "best", [1, 2]), {
      filters: { ...NO_FILTERS, text: "ca", game: "gap", tier: 2 },
      order: "newest",
    });
  });

  it("falls back to unset for nothing, junk, and values out of range", () => {
    assert.deepEqual(parseMemory(null, "missed", [1]), NO_MEMORY);
    assert.deepEqual(parseMemory("{nope", "missed", [1]), NO_MEMORY);
    assert.deepEqual(parseMemory("7", "missed", [1]), NO_MEMORY);
    const odd = parseMemory(
      JSON.stringify({
        text: 5,
        game: "x",
        tier: 9,
        when: "90",
        run: "4",
        order: "random",
      }),
      "missed",
      [1, 2],
    );

    assert.deepEqual(odd, NO_MEMORY);
  });
});

describe("packTiers", () => {
  it("lists each tier of the words and grammar once, easiest first", () => {
    const pack = {
      words: [{ tier: 3 }, { tier: 1 }, { tier: 3 }],
      grammar: [{ tier: 2 }],
    } as unknown as LanguagePack;

    assert.deepEqual(packTiers(pack), [1, 2, 3]);
  });
});
