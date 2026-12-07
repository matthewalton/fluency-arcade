/**
 * Unit tests for reading the Wordbook routes' JSON in the mobile app.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  entriesFromJson,
  isWordStats,
  joinPages,
  wordbookFromJson,
} from "./wordbookJson.ts";

const entry = (itemId: string) => ({
  itemId,
  kinds: [{ kind: "toTarget", right: 1, wrong: 2, timeouts: 1, run: 2 }],
  right: 1,
  misses: 3,
  timeouts: 1,
  firstSeenAt: "2026-12-01T10:00:00.000Z",
  lastMissedAt: "2026-12-06T10:00:00.000Z",
  averageMs: 2400,
});
const book = (entries: unknown[], page = 1) => ({
  seen: 4,
  missedCount: 3,
  bestCount: 1,
  page,
  pageCount: 2,
  entries,
  list: null,
});

describe("entriesFromJson", () => {
  it("reads entries, their days back as dates", () => {
    const read = entriesFromJson([entry("w1")])?.at(0);

    assert.ok(read);
    assert.equal(read.itemId, "w1");
    assert.deepEqual(read.firstSeenAt, new Date("2026-12-01T10:00:00.000Z"));
    assert.deepEqual(read.lastMissedAt, new Date("2026-12-06T10:00:00.000Z"));
    assert.equal(read.kinds.at(0)?.run, 2);
  });

  it("keeps an item never missed without a last miss", () => {
    const read = entriesFromJson([{ ...entry("w1"), lastMissedAt: null }]);

    assert.equal(read?.at(0)?.lastMissedAt, null);
  });

  it("refuses anything that isn't a list of entries", () => {
    assert.equal(entriesFromJson(null), null);
    assert.equal(entriesFromJson({}), null);
    assert.equal(entriesFromJson([{ ...entry("w1"), right: "1" }]), null);
    assert.equal(
      entriesFromJson([{ ...entry("w1"), firstSeenAt: "soon" }]),
      null,
    );
    assert.equal(
      entriesFromJson([{ ...entry("w1"), kinds: [{ kind: 3 }] }]),
      null,
    );
  });
});

describe("wordbookFromJson", () => {
  it("reads a page with its counts", () => {
    const read = wordbookFromJson(book([entry("w1")], 2));

    assert.ok(read);
    assert.equal(read.missedCount, 3);
    assert.equal(read.page, 2);
    assert.equal(read.pageCount, 2);
    assert.equal(read.entries.at(0)?.firstSeenAt instanceof Date, true);
    assert.equal(read.list, null);
  });

  it("refuses a page whose counts or entries don't read", () => {
    assert.equal(wordbookFromJson({ ...book([]), seen: null }), null);
    assert.equal(wordbookFromJson(book([{ itemId: 1 }])), null);
    assert.equal(wordbookFromJson("book"), null);
  });
});

describe("joinPages", () => {
  it("lists the pages' entries in order", () => {
    const pages = [
      wordbookFromJson(book([entry("a"), entry("b")])),
      wordbookFromJson(book([entry("c")], 2)),
    ].filter((p) => p !== null);

    assert.deepEqual(
      joinPages(pages).map((e) => e.itemId),
      ["a", "b", "c"],
    );
  });

  it("shows an item once when the list moved between pages", () => {
    const pages = [
      wordbookFromJson(book([entry("a"), entry("b")])),
      wordbookFromJson(book([entry("b"), entry("c")], 2)),
    ].filter((p) => p !== null);

    assert.deepEqual(
      joinPages(pages).map((e) => e.itemId),
      ["a", "b", "c"],
    );
  });
});

describe("isWordStats", () => {
  it("takes the route's stats, with or without an average", () => {
    assert.equal(
      isWordStats({
        rightInARow: 2,
        averageMs: 1800,
        wrongAnswers: [{ given: "gata", kind: "toBase", count: 1 }],
      }),
      true,
    );
    assert.equal(
      isWordStats({ rightInARow: 0, averageMs: null, wrongAnswers: [] }),
      true,
    );
  });

  it("refuses anything else", () => {
    for (const v of [
      null,
      "stats",
      {},
      { rightInARow: "2", averageMs: null, wrongAnswers: [] },
      { rightInARow: 2, averageMs: "fast", wrongAnswers: [] },
      { rightInARow: 2, averageMs: null, wrongAnswers: [{ given: 1 }] },
    ]) {
      assert.equal(isWordStats(v), false);
    }
  });
});
