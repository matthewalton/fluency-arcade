/**
 * Unit tests for an opened Wordbook row's HISTORY: the strip of its latest
 * answers and its speed line, read from its round log.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PromptKind, Reason } from "../../game/types.ts";
import {
  historyByGame,
  historyStrip,
  type LoggedRound,
  speedTrend,
} from "./wordHistory.ts";

/** A round on day `day` of December, Word Strike to the target language unless said otherwise. */
const round = (
  day: number,
  outcome: Reason,
  more: Partial<LoggedRound> = {},
): LoggedRound => ({
  at: new Date(2026, 11, day),
  minigame: "word-strike",
  direction: "toTarget",
  kind: "toTarget",
  outcome,
  answerMs: outcome === "correct" ? 2000 : null,
  given: null,
  ...more,
});

/** Right answers taking these times, newest first. */
const rights = (...ms: number[]): LoggedRound[] =>
  ms.map((answerMs, i) => round(30 - i, "correct", { answerMs }));

describe("historyStrip", () => {
  it("shows the latest 20 answers, oldest on the left", () => {
    const newestFirst = Array.from({ length: 25 }, (_, i) =>
      round(25 - i, i % 2 === 0 ? "correct" : "wrong"),
    );
    const strip = historyStrip(newestFirst, "all");

    assert.equal(strip.length, 20);
    assert.equal(strip.at(0)?.at.getDate(), 6);
    assert.equal(strip.at(-1)?.at.getDate(), 25);
  });

  it("shows just the answers there are when there are fewer than 20", () => {
    const strip = historyStrip(
      [round(2, "timeout"), round(1, "correct")],
      "all",
    );

    assert.deepEqual(
      strip.map((s) => s.outcome),
      ["correct", "timeout"],
    );
  });

  it("keeps each answer's day, game, direction and outcome", () => {
    const [square] = historyStrip(
      [
        round(4, "wrong", {
          minigame: "gap-guard",
          direction: null,
          kind: "gap",
        }),
      ],
      "all",
    );

    assert.deepEqual(square, {
      at: new Date(2026, 11, 4),
      minigame: "gap-guard",
      direction: null,
      outcome: "wrong",
    });
  });

  it("follows the Game filter by the round's prompt kind", () => {
    const strip = historyStrip(
      [
        round(3, "wrong", {
          minigame: "gap-guard",
          direction: null,
          kind: "gap",
        }),
        round(2, "correct", { minigame: "multiple-choice", direction: null }),
        round(1, "correct"),
      ],
      "word-strike",
    );

    assert.deepEqual(
      strip.map((s) => s.minigame),
      ["word-strike", "multiple-choice"],
    );
  });
});

describe("speedTrend", () => {
  it("is null under 6 timed right answers", () => {
    assert.equal(speedTrend(rights(1000, 1000, 1000, 1000, 1000), "all"), null);
    assert.equal(
      speedTrend(
        [
          ...rights(1000, 1000, 1000, 1000, 1000),
          round(1, "correct", { answerMs: null }),
        ],
        "all",
      ),
      null,
    );
  });

  it("reads getting faster when the latest 3 are 15% or more quicker than the 3 before", () => {
    assert.deepEqual(
      speedTrend(rights(1700, 1700, 1700, 2000, 2000, 2000), "all"),
      {
        trend: "faster",
        beforeMs: 2000,
        nowMs: 1700,
      },
    );
  });

  it("reads getting slower when the latest 3 are 15% or more slower", () => {
    assert.equal(
      speedTrend(rights(2300, 2300, 2300, 2000, 2000, 2000), "all")?.trend,
      "slower",
    );
  });

  it("reads steady inside 15% either way, at the latest 3's average", () => {
    assert.deepEqual(
      speedTrend(rights(1800, 1800, 1800, 2000, 2000, 2000), "all"),
      {
        trend: "steady",
        beforeMs: 2000,
        nowMs: 1800,
      },
    );
  });

  it("leaves out wrong and too slow answers and older right answers", () => {
    const newestFirst = [
      ...rights(1000, 1000),
      round(20, "wrong"),
      round(19, "timeout"),
      ...rights(1000, 2000, 2000, 2000, 9000, 9000),
    ];

    assert.deepEqual(speedTrend(newestFirst, "all"), {
      trend: "faster",
      beforeMs: 2000,
      nowMs: 1000,
    });
  });

  it("follows the Game filter", () => {
    const gap = (ms: number): LoggedRound =>
      round(1, "correct", {
        minigame: "gap-guard",
        direction: null,
        kind: "gap",
        answerMs: ms,
      });

    assert.equal(
      speedTrend(
        [...rights(1000, 1000, 1000), gap(5000), gap(5000), gap(5000)],
        "word-strike",
      ),
      null,
    );
    assert.equal(
      speedTrend(
        [...rights(1000, 1000, 1000), gap(5000), gap(5000), gap(5000)],
        "all",
      )?.trend,
      "faster",
    );
  });
});

describe("historyByGame", () => {
  it("works out the strip and speed line for every Game filter", () => {
    const kinds: PromptKind[] = ["toTarget", "gap"];
    const history = historyByGame(
      kinds.map((kind, i) =>
        round(i + 1, "correct", {
          kind,
          minigame: kind === "gap" ? "gap-guard" : "word-strike",
        }),
      ),
    );

    assert.equal(history.all.strip.length, 2);
    assert.equal(history["word-strike"].strip.length, 1);
    assert.equal(history.gap.strip.length, 1);
    assert.equal(history.match.strip.length, 0);
    assert.equal(history.all.speed, null);
  });
});
