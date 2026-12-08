/**
 * Unit tests for the Wordbook's weak spot (#599): the prompt kind with the
 * lowest share of right answers this week, when it stands out.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind } from "../../game/types.ts";
import { weakSpot } from "./weakSpot.ts";

const NOW = new Date("2026-12-08T12:00:00Z");
const DAY = 86_400_000;

/** `right` right and `wrong` wrong answers in one kind, `daysAgo` days ago. */
const answers = (
  promptKind: PromptKind,
  right: number,
  wrong: number,
  daysAgo = 1,
): AnswerRow[] =>
  Array.from({ length: right + wrong }, (_, i) => ({
    itemId: `${promptKind}-${String(i)}`,
    promptKind,
    outcome: i < right ? "correct" : "wrong",
    at: new Date(NOW.getTime() - daysAgo * DAY),
  }));

describe("weakSpot", () => {
  it("names the kind with the lowest share right, against the rest", () => {
    assert.deepEqual(
      weakSpot([...answers("gap", 7, 5), ...answers("toBase", 17, 3)], NOW),
      { kind: "gap", right: 7 / 12, rest: 17 / 20 },
    );
  });

  it("needs two kinds answered at least 10 times each", () => {
    assert.equal(
      weakSpot([...answers("gap", 2, 7), ...answers("toBase", 17, 3)], NOW),
      null,
    );
    assert.equal(weakSpot(answers("gap", 2, 10), NOW), null);
  });

  it("needs the kind 10 points or more below the rest", () => {
    // 70% against 79%: too close.
    assert.equal(
      weakSpot([...answers("gap", 7, 3), ...answers("toBase", 79, 21)], NOW),
      null,
    );
    // 70% against exactly 80%.
    assert.deepEqual(
      weakSpot([...answers("gap", 7, 3), ...answers("toBase", 8, 2)], NOW),
      { kind: "gap", right: 0.7, rest: 0.8 },
    );
  });

  it("counts only the last 7 days", () => {
    assert.equal(
      weakSpot([...answers("gap", 0, 10, 8), ...answers("toBase", 17, 3)], NOW),
      null,
    );
  });

  it("counts both matching kinds as one, and never Typing race", () => {
    assert.deepEqual(
      weakSpot(
        [
          ...answers("matchToTarget", 3, 3),
          ...answers("matchToBase", 2, 2),
          ...answers("toTarget", 9, 1),
          ...answers("typing", 0, 50),
        ],
        NOW,
      ),
      { kind: "matching", right: 0.5, rest: 0.9 },
    );
  });

  it("breaks a tie for lowest in the players' order of kinds", () => {
    assert.deepEqual(
      weakSpot(
        [
          ...answers("gap", 5, 5),
          ...answers("toTarget", 5, 5),
          ...answers("toBase", 20, 0),
        ],
        NOW,
      )?.kind,
      "toTarget",
    );
  });
});
