/**
 * Unit tests for reading the Wordbook routes' JSON in the mobile app.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { appWordbookFromJson, wordStatsFromJson } from "./wordbookJson.ts";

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
const grouped = (itemId: string, label: unknown) => ({
  ...entry(itemId),
  label,
  lastAt: "2026-12-07T10:00:00.000Z",
  nextDue: "2026-12-09T08:00:00.000Z",
});
const answer = (over: Record<string, unknown> = {}) => ({
  book: {
    counts: { due: 1, learning: 1, new: 1, solid: 1 },
    tomorrow: 2,
    groups: {
      due: [
        grouped("d1", {
          label: "due",
          recall: 0.6,
          missedAt: "2026-12-06T10:00:00.000Z",
        }),
      ],
      learning: [
        grouped("l1", { label: "learning", due: "2026-12-10T10:00:00.000Z" }),
      ],
      new: [grouped("n1", { label: "new", answers: 2 })],
      solid: [grouped("s1", { label: "solid", stability: 30 })],
    },
    whole: true,
    at: "2026-12-08T10:00:00.000Z",
  },
  boards: {
    weeks: [
      { solid: 1, right: null },
      { solid: 2, right: 0.8 },
    ],
    weak: { kind: "gap", right: 0.5, rest: 0.9 },
    focus: {
      kind: "gap",
      items: [
        { itemId: "d1", label: "due" },
        { itemId: "l1", label: "learning" },
      ],
    },
  },
  ...over,
});

describe("appWordbookFromJson", () => {
  it("reads the groups and the boards, their days back as dates", () => {
    const read = appWordbookFromJson(answer());

    assert.ok(read);
    assert.deepEqual(read.book.at, new Date("2026-12-08T10:00:00.000Z"));
    assert.equal(read.book.whole, true);
    assert.equal(read.book.counts.solid, 1);
    assert.equal(read.book.tomorrow, 2);

    const due = read.book.groups.due.at(0);

    assert.ok(due);
    assert.deepEqual(due.lastAt, new Date("2026-12-07T10:00:00.000Z"));
    assert.deepEqual(due.nextDue, new Date("2026-12-09T08:00:00.000Z"));
    assert.deepEqual(due.firstSeenAt, new Date("2026-12-01T10:00:00.000Z"));
    assert.deepEqual(due.label, {
      label: "due",
      recall: 0.6,
      missedAt: new Date("2026-12-06T10:00:00.000Z"),
    });
    assert.deepEqual(read.book.groups.learning.at(0)?.label, {
      label: "learning",
      due: new Date("2026-12-10T10:00:00.000Z"),
    });
    assert.deepEqual(read.boards.weeks.at(0), { solid: 1, right: null });
    assert.equal(read.boards.weak?.kind, "gap");
    assert.deepEqual(read.boards.focus?.items.at(1), {
      itemId: "l1",
      label: "learning",
    });
  });

  it("keeps a DUE item never missed, and boards with no weak spot or focus", () => {
    const base = answer();
    const read = appWordbookFromJson({
      ...base,
      book: {
        ...base.book,
        groups: {
          ...base.book.groups,
          due: [grouped("d1", { label: "due", recall: 0.6, missedAt: null })],
        },
      },
      boards: { weeks: [], weak: null, focus: null },
    });

    assert.ok(read);
    assert.deepEqual(read.book.groups.due.at(0)?.label, {
      label: "due",
      recall: 0.6,
      missedAt: null,
    });
    assert.equal(read.boards.weak, null);
    assert.equal(read.boards.focus, null);
  });

  it("refuses an answer whose groups or boards don't read", () => {
    const base = answer();

    assert.equal(appWordbookFromJson(null), null);
    assert.equal(appWordbookFromJson({ book: base.book }), null);
    assert.equal(
      appWordbookFromJson({
        ...base,
        book: {
          ...base.book,
          groups: { ...base.book.groups, new: [grouped("n1", { label: "x" })] },
        },
      }),
      null,
    );
    assert.equal(
      appWordbookFromJson({ ...base, book: { ...base.book, at: "soon" } }),
      null,
    );
    assert.equal(
      appWordbookFromJson({ ...base, book: { ...base.book, tomorrow: "2" } }),
      null,
    );
    assert.equal(
      appWordbookFromJson({
        ...base,
        book: {
          ...base.book,
          groups: {
            ...base.book.groups,
            new: [
              { ...grouped("n1", { label: "new", answers: 2 }), nextDue: 1 },
            ],
          },
        },
      }),
      null,
    );
    assert.equal(
      appWordbookFromJson({
        ...base,
        boards: { ...base.boards, weak: { kind: "typing", right: 1, rest: 1 } },
      }),
      null,
    );
    assert.equal(
      appWordbookFromJson({
        ...base,
        boards: {
          ...base.boards,
          focus: { kind: "gap", items: [{ itemId: "s1", label: "solid" }] },
        },
      }),
      null,
    );
  });
});

const SQUARE = {
  at: "2026-12-04T10:00:00.000Z",
  minigame: "word-strike",
  direction: "toBase",
  outcome: "correct",
  answerMs: 1600,
};
const stats = (more: Record<string, unknown> = {}) => ({
  rightInARow: 2,
  averageMs: 1800,
  wrongAnswers: [{ given: "gata", kind: "toBase", count: 1 }],
  recall: 0.52,
  right: 9,
  total: 14,
  firstSeenAt: "2026-11-21T09:00:00.000Z",
  games: [
    {
      minigame: "word-strike",
      direction: "toBase",
      right: 8,
      total: 10,
      weak: false,
      strip: [SQUARE],
    },
    {
      minigame: "gap-guard",
      direction: null,
      right: 1,
      total: 4,
      weak: true,
      strip: [],
    },
  ],
  ...more,
});

describe("wordStatsFromJson", () => {
  it("reads the route's stats, its days back as dates", () => {
    const read = wordStatsFromJson(stats());

    assert.ok(read);
    assert.equal(read.rightInARow, 2);
    assert.equal(read.recall, 0.52);
    assert.equal(read.right, 9);
    assert.equal(read.total, 14);
    assert.deepEqual(read.firstSeenAt, new Date("2026-11-21T09:00:00.000Z"));
    assert.deepEqual(read.games.at(0)?.strip, [
      { ...SQUARE, at: new Date("2026-12-04T10:00:00.000Z") },
    ]);
    assert.equal(read.games.at(1)?.weak, true);
  });

  it("takes stats with no average, recall, times or games", () => {
    const read = wordStatsFromJson(
      stats({
        averageMs: null,
        recall: null,
        games: [
          {
            minigame: "word-strike",
            direction: "toBase",
            right: 0,
            total: 1,
            weak: false,
            strip: [{ ...SQUARE, outcome: "timeout", answerMs: null }],
          },
        ],
      }),
    );

    assert.equal(read?.averageMs, null);
    assert.equal(read.recall, null);
    assert.equal(read.games.at(0)?.strip.at(0)?.answerMs, null);
    assert.deepEqual(wordStatsFromJson(stats({ games: [] }))?.games, []);
  });

  it("refuses anything else", () => {
    const row = stats().games[0];
    const withSquare = (square: Record<string, unknown>) =>
      stats({ games: [{ ...row, strip: [square] }] });

    for (const v of [
      null,
      "stats",
      {},
      stats({ rightInARow: "2" }),
      stats({ averageMs: "fast" }),
      stats({ wrongAnswers: [{ given: 1 }] }),
      stats({ recall: "half" }),
      stats({ right: null }),
      stats({ firstSeenAt: "not a day" }),
      stats({ games: [{ ...row, weak: "yes" }] }),
      stats({ games: [{ minigame: "gap-guard" }] }),
      withSquare({ ...SQUARE, at: "not a day" }),
      withSquare({ ...SQUARE, minigame: 7 }),
      withSquare({ ...SQUARE, outcome: "maybe" }),
      withSquare({ ...SQUARE, answerMs: "quick" }),
    ]) {
      assert.equal(wordStatsFromJson(v), null);
    }
  });
});
