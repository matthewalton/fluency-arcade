/**
 * Unit tests for a labelled row's interface text (#590).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { labelMeta, whyText } from "./labelText.ts";

/** A translator that shows the key and its values, so a test reads which text was picked. */
const t = (key: string, values?: Record<string, string | number | Date>) =>
  values
    ? `${key}(${Object.entries(values)
        .map(([k, v]) => `${k}=${v instanceof Date ? v.toISOString() : v}`)
        .join(",")})`
    : key;

const NOW = new Date("2026-12-08T12:00:00Z");
const DAY = 86_400_000;
const ago = (days: number) => new Date(NOW.getTime() - days * DAY);

describe("whyText", () => {
  it("gives a DUE item's recall chance as a whole percent", () => {
    assert.equal(
      whyText({ label: "due", recall: 0.816, missedAt: null }, NOW, t),
      "wordbook.why.dueRecall(n=82)",
    );
  });

  it("gives a DUE item's last miss when one of its cards was missed", () => {
    assert.equal(
      whyText({ label: "due", recall: 0.95, missedAt: ago(4) }, NOW, t),
      `wordbook.why.dueMissed(at=${ago(4).toISOString()})`,
    );
  });

  it("gives a NEW item's answers so far", () => {
    assert.equal(
      whyText({ label: "new", answers: 2 }, NOW, t),
      "wordbook.why.new(n=2)",
    );
  });

  it("gives a SOLID item's stability in days, weeks or months", () => {
    assert.equal(
      whyText({ label: "solid", stability: 35.4 }, NOW, t),
      "wordbook.why.solidWeeks(n=5)",
    );
    assert.equal(
      whyText({ label: "solid", stability: 75 }, NOW, t),
      "wordbook.why.solidMonths(n=3)",
    );
    assert.equal(
      whyText({ label: "solid", stability: 12 }, NOW, t),
      "wordbook.why.solidDays(n=12)",
    );
  });

  it("gives a LEARNING item's days until due, at least one", () => {
    assert.equal(
      whyText(
        { label: "learning", due: new Date(NOW.getTime() + 2.6 * DAY) },
        NOW,
        t,
      ),
      "wordbook.why.learning(n=3)",
    );
    assert.equal(
      whyText(
        { label: "learning", due: new Date(NOW.getTime() + 60_000) },
        NOW,
        t,
      ),
      "wordbook.why.learning(n=1)",
    );
  });
});

describe("labelMeta", () => {
  const entry = { right: 3, misses: 4, lastAt: new Date() };

  it("shows a missed DUE item as missed, on the day", () => {
    const meta = labelMeta(
      { label: "due", recall: 0.95, missedAt: new Date() },
      entry,
      t,
    );

    assert.deepEqual(meta, {
      main: "wordbook.missedMeta",
      sub: "days.today",
      tone: "bad",
    });
  });

  it("shows any other DUE item's recall chance", () => {
    assert.equal(
      labelMeta({ label: "due", recall: 0.5, missedAt: null }, entry, t).main,
      "wordbook.recallMeta(n=50)",
    );
  });

  it("shows right out of all for LEARNING and SOLID, and the answers for NEW", () => {
    const learning = labelMeta({ label: "learning", due: NOW }, entry, t);

    assert.equal(learning.main, "wordbook.rightOf(right=3,total=7)");
    assert.equal(
      labelMeta({ label: "solid", stability: 30 }, entry, t).tone,
      "good",
    );
    assert.equal(
      labelMeta({ label: "new", answers: 1 }, entry, t).main,
      "wordbook.seenMeta(n=1)",
    );
  });
});
