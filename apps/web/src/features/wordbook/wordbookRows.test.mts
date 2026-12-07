/**
 * Unit tests for which rows a Wordbook tab shows: the server's page, or the
 * browser's page of the whole list through the search and filters.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { NO_FILTERS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import { wordbookRows } from "./wordbookRows.ts";

const entry = (itemId: string, lastMissedAt: Date | null = null) => ({
  itemId,
  kinds: [{ kind: "toBase" as const, run: 0 }],
  lastMissedAt,
});
const facts = (itemId: string) => ({ tier: 1, words: [itemId] });

describe("wordbookRows", () => {
  it("shows the server's page when no whole list is here", () => {
    const page = { entries: [entry("a")], page: 3, pageCount: 4, list: null };

    assert.deepEqual(
      wordbookRows(page, { filters: NO_FILTERS, page: 1, size: 2, facts }),
      { entries: [entry("a")], page: 3, pageCount: 4, matches: null },
    );
  });

  it("pages the whole list's matches in the browser", () => {
    const list = ["cat", "car", "dog", "cow", "cab"].map((id) => entry(id));
    const rows = wordbookRows(
      { entries: [], page: 1, pageCount: 1, list },
      { filters: { ...NO_FILTERS, text: "ca" }, page: 2, size: 2, facts },
    );

    assert.deepEqual(
      rows.entries.map((e) => e.itemId),
      ["cab"],
    );
    assert.equal(rows.page, 2);
    assert.equal(rows.pageCount, 2);
    assert.deepEqual(
      rows.matches?.map((e) => e.itemId),
      ["cat", "car", "cab"],
    );
  });

  it("starts When at the player's own midnight", () => {
    // 7 days reach back to local midnight 7 days before today.
    const now = new Date(2026, 11, 10, 9, 0);
    const list = [
      entry("in", new Date(2026, 11, 3, 0, 30)),
      entry("out", new Date(2026, 11, 2, 23, 30)),
    ];
    const rows = wordbookRows(
      { entries: [], page: 1, pageCount: 1, list },
      { filters: { ...NO_FILTERS, when: "7" }, page: 1, size: 20, facts, now },
    );

    assert.deepEqual(
      rows.matches?.map((e) => e.itemId),
      ["in"],
    );
  });

  it("pages the plain list when the filters were just cleared", () => {
    const list = ["a", "b", "c"].map((id) => entry(id));
    const rows = wordbookRows(
      { entries: [], page: 1, pageCount: 1, list },
      { filters: NO_FILTERS, page: 2, size: 2, facts },
    );

    assert.deepEqual(
      rows.entries.map((e) => e.itemId),
      ["c"],
    );
    assert.equal(rows.matches, null);
  });
});
