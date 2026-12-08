/**
 * Unit tests for which rows each Wordbook group shows: the server's rows, or
 * the browser's first matches of every item through the search and filters.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { NO_FILTERS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import { shownGroups } from "./shownGroups.ts";
import { FIRST_SHOWN } from "./wordbookUrl.ts";

const entry = (itemId: string) => ({
  itemId,
  kinds: [{ kind: "toBase" as const, run: 0 }],
  lastMissedAt: null,
});
const facts = (itemId: string) => ({ tier: 1, words: [itemId] });
const ids = (rows: { itemId: string }[]) => rows.map((r) => r.itemId);
const many = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => entry(`${prefix}${String(i)}`));

describe("shownGroups", () => {
  it("shows the server's rows, with SHOW MORE's count up to 20", () => {
    const { groups, matches } = shownGroups(
      {
        counts: { due: 2, learning: 40, new: 0, solid: 6 },
        groups: {
          due: many("d", 2),
          learning: many("l", 5),
          new: [],
          solid: many("s", 5),
        },
        whole: false,
      },
      { filters: NO_FILTERS, shown: FIRST_SHOWN, facts },
    );

    assert.deepEqual(ids(groups.learning.rows), ids(many("l", 5)));
    assert.equal(groups.learning.more, 20);
    assert.equal(groups.solid.more, 1);
    assert.equal(groups.due.more, 0);
    assert.equal(groups.learning.matched, null);
    assert.equal(matches, null);
  });

  it("filters every item in the browser and shows each group's first matches", () => {
    const { groups, matches } = shownGroups(
      {
        counts: { due: 3, learning: 8, new: 0, solid: 1 },
        groups: {
          due: [entry("cat"), entry("dog"), entry("car")],
          learning: [...many("ca", 7), entry("cow")],
          new: [],
          solid: [entry("owl")],
        },
        whole: true,
      },
      {
        filters: { ...NO_FILTERS, text: "ca" },
        shown: { ...FIRST_SHOWN, learning: 6 },
        facts,
      },
    );

    assert.deepEqual(ids(groups.due.rows), ["cat", "car"]);
    assert.deepEqual([groups.due.matched, groups.due.total], [2, 3]);
    assert.equal(groups.learning.rows.length, 6);
    assert.equal(groups.learning.more, 1);
    assert.equal(groups.solid.matched, 0);
    assert.deepEqual(ids(matches ?? []), ["cat", "car", ...ids(many("ca", 7))]);
  });

  it("cuts every item to each group's shown count when nothing is filtering", () => {
    const { groups, matches } = shownGroups(
      {
        counts: { due: 0, learning: 0, new: 9, solid: 0 },
        groups: { due: [], learning: [], new: many("n", 9), solid: [] },
        whole: true,
      },
      { filters: NO_FILTERS, shown: FIRST_SHOWN, facts },
    );

    assert.equal(groups.new.rows.length, 5);
    assert.equal(groups.new.more, 4);
    assert.equal(matches, null);
  });
});
