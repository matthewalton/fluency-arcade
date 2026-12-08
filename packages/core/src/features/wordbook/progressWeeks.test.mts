/**
 * Unit tests for PROGRESS's weeks (#599): solid items at the end of each
 * rolling week and the share of right answers in it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import { progressWeeks } from "./progressWeeks.ts";

const NOW = new Date("2026-12-08T12:00:00Z");
const DAY = 86_400_000;

const row = (
  itemId: string,
  daysAgo: number,
  outcome: Reason = "correct",
  promptKind: PromptKind = "toTarget",
): AnswerRow => ({
  itemId,
  promptKind,
  outcome,
  at: new Date(NOW.getTime() - daysAgo * DAY),
});

describe("progressWeeks", () => {
  it("has no weeks before the first round", () => {
    assert.deepEqual(progressWeeks([], NOW), []);
  });

  it("is one week (the first) while the first round is under 7 days old", () => {
    assert.deepEqual(
      progressWeeks([row("a", 6.9), row("b", 1, "wrong")], NOW),
      [{ solid: 0, right: 0.5 }],
    );
  });

  it("draws only the weeks since the first round, at most 6, oldest first", () => {
    assert.equal(progressWeeks([row("a", 7.5)], NOW).length, 2);
    assert.equal(progressWeeks([row("a", 20)], NOW).length, 3);
    assert.equal(progressWeeks([row("a", 90)], NOW).length, 6);
  });

  it("gives each week's share of right answers, null for a week with none, Typing race aside", () => {
    const weeks = progressWeeks(
      [
        row("a", 15, "wrong"),
        row("a", 2, "correct"),
        row("b", 3, "timeout"),
        row("c", 1, "correct"),
        row("c", 1, "correct"),
        row("d", 1, "wrong", "typing"),
      ],
      NOW,
    );

    assert.deepEqual(
      weeks.map((w) => w.right),
      [0, null, 0.75],
    );
  });

  it("counts the items SOLID at each week's end, from the answers up to then", () => {
    // Two answers by 35 days ago (NEW then); SOLID now.
    const weeks = progressWeeks(
      [60, 55, 30, 1].map((d) => row("s", d)),
      NOW,
    );

    assert.equal(weeks.at(0)?.solid, 0);
    assert.equal(weeks.at(-1)?.solid, 1);
  });
});
