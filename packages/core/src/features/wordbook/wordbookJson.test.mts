/**
 * Unit tests for reading the Wordbook routes' JSON in the mobile app.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  entriesFromJson,
  joinPages,
  wordbookFromJson,
  wordStatsFromJson,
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

const noHistory = { strip: [], speed: null };
const stats = (more: Record<string, unknown> = {}) => ({
  rightInARow: 2,
  averageMs: 1800,
  wrongAnswers: [{ given: "gata", kind: "toBase", count: 1 }],
  history: {
    all: {
      strip: [
        {
          at: "2026-12-04T10:00:00.000Z",
          minigame: "word-strike",
          direction: "toBase",
          outcome: "wrong",
        },
      ],
      speed: { trend: "faster", beforeMs: 2100, nowMs: 1600 },
    },
    "word-strike": noHistory,
    gap: noHistory,
    match: noHistory,
    typing: noHistory,
  },
  where: {
    lines: [
      { minigame: "word-strike", direction: "toBase", right: 8, total: 10 },
      { minigame: "gap-guard", direction: null, right: 1, total: 4 },
    ],
    weak: { minigame: "gap-guard", direction: null, right: 1, total: 4 },
  },
  ...more,
});

describe("wordStatsFromJson", () => {
  it("reads the route's stats, the strip's days back as dates", () => {
    const read = wordStatsFromJson(stats());

    assert.ok(read);
    assert.equal(read.rightInARow, 2);
    assert.deepEqual(
      read.history.all.strip.at(0)?.at,
      new Date("2026-12-04T10:00:00.000Z"),
    );
    assert.equal(read.history.all.speed?.trend, "faster");
    assert.equal(read.where.lines.length, 2);
    assert.equal(read.where.weak?.minigame, "gap-guard");
  });

  it("takes stats with no average, speed line or weak spot", () => {
    const read = wordStatsFromJson(
      stats({ averageMs: null, where: { lines: [], weak: null } }),
    );

    assert.equal(read?.averageMs, null);
    assert.equal(read.where.weak, null);
  });

  it("refuses anything else", () => {
    const strip = (square: Record<string, unknown>) =>
      stats({
        history: { ...stats().history, all: { strip: [square], speed: null } },
      });
    const square = stats().history.all.strip[0];

    for (const v of [
      null,
      "stats",
      {},
      stats({ rightInARow: "2" }),
      stats({ averageMs: "fast" }),
      stats({ wrongAnswers: [{ given: 1 }] }),
      stats({ history: { all: noHistory } }),
      strip({ ...square, at: "not a day" }),
      strip({ ...square, minigame: 7 }),
      strip({ ...square, outcome: "maybe" }),
      stats({ where: { lines: [{ minigame: "gap-guard" }], weak: null } }),
    ]) {
      assert.equal(wordStatsFromJson(v), null);
    }
  });
});
