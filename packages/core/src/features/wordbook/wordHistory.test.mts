/**
 * Unit tests for an opened Wordbook row's strip: the item's latest answers,
 * read from its round log.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Reason } from "../../game/types.ts";
import { historyStrip, type LoggedRound } from "./wordHistory.ts";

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

describe("historyStrip", () => {
  it("shows the latest 20 answers, oldest on the left", () => {
    const newestFirst = Array.from({ length: 25 }, (_, i) =>
      round(25 - i, i % 2 === 0 ? "correct" : "wrong"),
    );
    const strip = historyStrip(newestFirst);

    assert.equal(strip.length, 20);
    assert.equal(strip.at(0)?.at.getDate(), 6);
    assert.equal(strip.at(-1)?.at.getDate(), 25);
  });

  it("shows just the answers there are when there are fewer than 20", () => {
    const strip = historyStrip([round(2, "timeout"), round(1, "correct")]);

    assert.deepEqual(
      strip.map((s) => s.outcome),
      ["correct", "timeout"],
    );
  });

  it("keeps each answer's day, game, direction, outcome and time", () => {
    const [square] = historyStrip([
      round(4, "wrong", {
        minigame: "gap-guard",
        direction: null,
        kind: "gap",
      }),
    ]);

    assert.deepEqual(square, {
      at: new Date(2026, 11, 4),
      minigame: "gap-guard",
      direction: null,
      outcome: "wrong",
      answerMs: null,
    });
  });
});
