/**
 * Unit tests for the Wordbook's search and filters.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { LanguagePack } from "../../packs/types.ts";
import {
  filterEntries,
  filtersOn,
  isFiltering,
  type ItemFacts,
  longestRun,
  NO_FILTERS,
  packTiers,
} from "./wordbookFilter.ts";

const NOW = new Date(2026, 11, 10, 15, 30);
const daysAgo = (n: number, hour = 12) => new Date(2026, 11, 10 - n, hour);
const entry = (
  itemId: string,
  lastMissedAt: Date | null,
  ...kinds: ("toTarget" | "toBase" | "gap" | "matchToBase")[]
) => ({
  itemId,
  lastMissedAt,
  kinds: kinds.map((kind) => ({ kind, run: 1 })),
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
const ids = (f: Parameters<typeof filterEntries>[1]) =>
  filterEntries(entries, f, (id) => facts[id], NOW).map((e) => e.itemId);

describe("filterEntries", () => {
  it("shows every item the pack knows with nothing set", () => {
    assert.deepEqual(ids(NO_FILTERS), ["cafe", "gato", "casa"]);
  });

  it("searches the target word and every meaning, ignoring case and accents", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, text: "CAFE" }), ["cafe"]);
    assert.deepEqual(ids({ ...NO_FILTERS, text: " hom " }), ["casa"]);
    assert.deepEqual(ids({ ...NO_FILTERS, text: "cat" }), ["gato"]);
  });

  it("keeps the voicing marks on kana, so が is not か", () => {
    const kana = [
      entry("tenki", daysAgo(1), "toBase"),
      entry("denki", daysAgo(1), "toBase"),
      entry("koko", daysAgo(1), "toBase"),
      entry("gogo", daysAgo(1), "toBase"),
    ];
    const kanaFacts: Record<string, ItemFacts> = {
      tenki: { tier: 1, words: ["天気", "てんき", "weather"] },
      denki: { tier: 1, words: ["電気", "でんき", "electricity"] },
      koko: { tier: 1, words: ["ここ", "here"] },
      gogo: { tier: 1, words: ["午後", "ごご", "p.m."] },
    };
    const search = (text: string) =>
      filterEntries(
        kana,
        { ...NO_FILTERS, text },
        (id) => kanaFacts[id],
        NOW,
      ).map((e) => e.itemId);

    assert.deepEqual(search("てんき"), ["tenki"]);
    assert.deepEqual(search("でんき"), ["denki"]);
    assert.deepEqual(search("ごご"), ["gogo"]);
    assert.deepEqual(search("ここ"), ["koko"]);
    assert.deepEqual(search("て"), ["tenki"]);
  });

  it("filters by the game an item has history in", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, game: "word-strike" }), [
      "cafe",
      "gato",
      "casa",
    ]);
    assert.deepEqual(ids({ ...NO_FILTERS, game: "gap" }), ["gato"]);
    assert.deepEqual(ids({ ...NO_FILTERS, game: "match" }), ["casa"]);
    assert.deepEqual(ids({ ...NO_FILTERS, game: "match" }), ["casa"]);
  });

  it("filters by tier, and combines with the rest", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, tier: 1 }), ["cafe", "casa"]);
    assert.deepEqual(
      ids({ ...NO_FILTERS, text: "a", game: "word-strike", tier: 1 }),
      ["cafe", "casa"],
    );
    assert.deepEqual(ids({ ...NO_FILTERS, text: "zzz" }), []);
  });
});

describe("When filter", () => {
  it("keeps items last missed since local midnight 7 or 30 days ago", () => {
    assert.deepEqual(ids({ ...NO_FILTERS, when: "7" }), ["cafe", "gato"]);
    assert.deepEqual(ids({ ...NO_FILTERS, when: "30" }), [
      "cafe",
      "gato",
      "casa",
    ]);
  });

  it("drops an item with no miss date, and combines with the rest", () => {
    const withNone = [...entries, entry("nodate", null)];
    const f = (when: "7" | "30") =>
      filterEntries(
        withNone,
        { ...NO_FILTERS, when },
        () => facts.cafe,
        NOW,
      ).map((e) => e.itemId);

    assert.ok(!f("30").includes("nodate"));
    assert.deepEqual(ids({ ...NO_FILTERS, when: "7", tier: 1 }), ["cafe"]);
    assert.deepEqual(ids({ ...NO_FILTERS, when: "7", text: "cat" }), ["gato"]);
  });
});

describe("RUN filter", () => {
  type Kind = "toTarget" | "toBase" | "gap";
  const runs = (itemId: string, ...kinds: [Kind, number][]) => ({
    itemId,
    lastMissedAt: daysAgo(1),
    kinds: kinds.map(([kind, run]) => ({ kind, run })),
  });
  const onRuns = [
    runs("cafe", ["toBase", 3]),
    runs("gato", ["toTarget", 1], ["gap", 2]),
    runs("casa", ["toTarget", 0], ["toBase", 1]),
  ];
  const f = (filters: Parameters<typeof filterEntries>[1]) =>
    filterEntries(onRuns, filters, (id) => facts[id], NOW).map((e) => e.itemId);

  it("keeps every item on ANY, even one whose run a right answer reset", () => {
    assert.deepEqual(f({ ...NO_FILTERS, run: "any" }), [
      "cafe",
      "gato",
      "casa",
    ]);
  });

  it("keeps items missed at least 2 or 3 times in a row in some prompt kind", () => {
    assert.deepEqual(f({ ...NO_FILTERS, run: "2" }), ["cafe", "gato"]);
    assert.deepEqual(f({ ...NO_FILTERS, run: "3" }), ["cafe"]);
  });

  it("counts only the chosen game's prompt kinds, each direction on its own", () => {
    assert.deepEqual(f({ ...NO_FILTERS, run: "2", game: "word-strike" }), [
      "cafe",
    ]);
    assert.deepEqual(f({ ...NO_FILTERS, run: "2", game: "gap" }), ["gato"]);
    assert.deepEqual(f({ ...NO_FILTERS, run: "2", tier: 1 }), ["cafe"]);
  });
});

describe("longestRun", () => {
  const kinds = [
    { kind: "toTarget" as const, run: 1 },
    { kind: "toBase" as const, run: 0 },
    { kind: "gap" as const, run: 4 },
  ];

  it("is the item's longest run across its prompt kinds, not their sum", () => {
    assert.equal(longestRun(kinds, "all"), 4);
    assert.equal(longestRun(kinds, "word-strike"), 1);
  });

  it("is 0 when a right answer ended every run, or the game has no history", () => {
    assert.equal(longestRun([{ kind: "toBase", run: 0 }], "all"), 0);
    assert.equal(longestRun(kinds, "match"), 0);
  });
});

describe("isFiltering", () => {
  it("is off for blank text and All", () => {
    assert.equal(isFiltering({ ...NO_FILTERS, text: "  " }), false);
    assert.equal(isFiltering({ ...NO_FILTERS, tier: 2 }), true);
    assert.equal(isFiltering({ ...NO_FILTERS, when: "30" }), true);
    assert.equal(isFiltering({ ...NO_FILTERS, run: "2" }), true);
  });
});

describe("filtersOn", () => {
  it("counts no filters on a plain list", () => {
    assert.equal(filtersOn(NO_FILTERS), 0);
  });

  it("counts each filter group that is on, but not the search", () => {
    assert.equal(
      filtersOn({ ...NO_FILTERS, text: "cafe", game: "gap", tier: 2 }),
      2,
    );
    assert.equal(
      filtersOn({ text: "", game: "match", tier: 1, when: "7", run: "3" }),
      4,
    );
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
