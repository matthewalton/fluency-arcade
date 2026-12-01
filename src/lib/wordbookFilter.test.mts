/**
 * Unit tests for the Wordbook's search and filters.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterEntries, isFiltering, NO_FILTERS, type ItemFacts } from "./wordbookFilter.ts";

const entry = (itemId: string, ...kinds: ("toTarget" | "toBase" | "gap" | "matchToBase")[]) => ({
  itemId,
  kinds: kinds.map((kind) => ({ kind })),
});
const entries = [entry("cafe", "toBase"), entry("gato", "toTarget", "gap"), entry("casa", "toTarget", "matchToBase"), entry("gone")];
const facts: Record<string, ItemFacts> = {
  cafe: { tier: 1, words: ["café", "coffee"] },
  gato: { tier: 2, words: ["gato", "cat"] },
  casa: { tier: 1, words: ["casa", "house", "home"] },
};
const ids = (f: Parameters<typeof filterEntries>[1]) => filterEntries(entries, f, (id) => facts[id]).map((e) => e.itemId);

describe("filterEntries", () => {
  it("shows every item the pack knows with nothing set", () => {
    assert.deepEqual(ids(NO_FILTERS), ["cafe", "gato", "casa"]);
  });

  it("searches the target word and every meaning, ignoring case and accents", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, text: "CAFE" }), ["cafe"]);
    assert.deepEqual(ids({ ...NO_FILTERS, text: " hom " }), ["casa"]);
    assert.deepEqual(ids({ ...NO_FILTERS, text: "cat" }), ["gato"]);
  });

  it("filters by the game an item has history in", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, game: "word-strike" }), ["cafe", "gato", "casa"]);
    assert.deepEqual(ids({ ...NO_FILTERS, game: "gap" }), ["gato"]);
    assert.deepEqual(ids({ ...NO_FILTERS, game: "match" }), ["casa"]);
  });

  it("filters by tier, and combines with the rest", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, tier: 1 }), ["cafe", "casa"]);
    assert.deepEqual(ids({ text: "a", game: "word-strike", tier: 1 }), ["cafe", "casa"]);
    assert.deepEqual(ids({ ...NO_FILTERS, text: "zzz" }), []);
  });
});

describe("isFiltering", () => {
  it("is off for blank text and All", () => {
    assert.equal(isFiltering({ ...NO_FILTERS, text: "  " }), false);
    assert.equal(isFiltering({ ...NO_FILTERS, tier: 2 }), true);
  });
});
