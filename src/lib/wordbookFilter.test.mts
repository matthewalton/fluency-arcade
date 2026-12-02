/**
 * Unit tests for the Wordbook's search and filters.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterEntries, isFiltering, narrowMissed, NO_FILTERS, type ItemFacts } from "./wordbookFilter.ts";

const NOW = new Date(2026, 11, 10, 15, 30);
const daysAgo = (n: number, hour = 12) => new Date(2026, 11, 10 - n, hour);
const entry = (itemId: string, lastMissedAt: Date | null, ...kinds: ("toTarget" | "toBase" | "gap" | "matchToBase")[]) => ({
  itemId,
  lastMissedAt,
  kinds: kinds.map((kind) => ({ kind })),
});
const entries = [
  entry("cafe", daysAgo(1), "toBase"),
  entry("gato", daysAgo(7), "toTarget", "gap"),
  entry("casa", daysAgo(30), "toTarget", "matchToBase"),
  entry("gone", daysAgo(0)),
];
const facts: Record<string, ItemFacts> = {
  cafe: { tier: 1, words: ["café", "coffee"] },
  gato: { tier: 2, words: ["gato", "cat"] },
  casa: { tier: 1, words: ["casa", "house", "home"] },
};
const ids = (f: Parameters<typeof filterEntries>[1]) => filterEntries(entries, f, (id) => facts[id], NOW).map((e) => e.itemId);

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
    assert.deepEqual(ids({ ...NO_FILTERS, game: "match" }), ["casa"]);
  });

  it("filters by tier, and combines with the rest", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, tier: 1 }), ["cafe", "casa"]);
    assert.deepEqual(ids({ ...NO_FILTERS, text: "a", game: "word-strike", tier: 1 }), ["cafe", "casa"]);
    assert.deepEqual(ids({ ...NO_FILTERS, text: "zzz" }), []);
  });
});

describe("When filter", () => {
  it("keeps items last missed since local midnight 7 or 30 days ago", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, when: "7" }), ["cafe", "gato"]);
    assert.deepEqual(ids({ ...NO_FILTERS, when: "30" }), ["cafe", "gato", "casa"]);
  });

  it("drops an item with no miss date, and combines with the rest", () => {
    const withNone = [...entries, entry("nodate", null)];
    const f = (when: "7" | "30") => filterEntries(withNone, { ...NO_FILTERS, when }, () => facts.cafe, NOW).map((e) => e.itemId);
    assert.ok(!f("30").includes("nodate"));
    assert.deepEqual(ids({ ...NO_FILTERS, when: "7", tier: 1 }), ["cafe"]);
    assert.deepEqual(ids({ ...NO_FILTERS, when: "7", text: "cat" }), ["gato"]);
  });
});

describe("isFiltering", () => {
  it("is off for blank text and All", () => {
    assert.equal(isFiltering({ ...NO_FILTERS, text: "  " }), false);
    assert.equal(isFiltering({ ...NO_FILTERS, tier: 2 }), true);
    assert.equal(isFiltering({ ...NO_FILTERS, when: "30" }), true);
  });
});

describe("narrowMissed", () => {
  const missed = { toTarget: ["a", "b", "c"], gap: ["b", "d"] };

  it("keeps only the filtered items in each kind, and leaves unloaded kinds unloaded", () => {
    assert.deepEqual(narrowMissed(missed, ["b", "c", "z"]), { toTarget: ["b", "c"], gap: ["b"] });
  });

  it("gives every list back when nothing is filtered", () => {
    assert.equal(narrowMissed(missed, null), missed);
  });

  it("empties every list when the filter matches nothing", () => {
    assert.deepEqual(narrowMissed(missed, []), { toTarget: [], gap: [] });
  });
});
