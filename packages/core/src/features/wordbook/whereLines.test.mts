/**
 * Unit tests for an opened Wordbook row's WHERE: one line per game and
 * direction the item was answered in, and its weak spot.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { MinigameId } from "../../game/minigames/shared/ids.ts";
import type { Direction, Reason } from "../../game/types.ts";
import { whereLines } from "./whereLines.ts";

/** `right` right answers then `misses` wrong ones in one game and direction. */
const answers = (
  minigame: MinigameId,
  direction: Direction | null,
  right: number,
  misses: number,
) =>
  [
    ...Array.from({ length: right }, (): Reason => "correct"),
    ...Array.from({ length: misses }, (): Reason => "wrong"),
  ].map((outcome) => ({ minigame, direction, outcome }));

describe("whereLines", () => {
  it("has one line per game and direction, most answers first", () => {
    const { lines } = whereLines([
      ...answers("gap-guard", null, 1, 1),
      ...answers("word-strike", "toTarget", 8, 2),
      ...answers("word-strike", "toBase", 2, 1),
    ]);

    assert.deepEqual(lines, [
      { minigame: "word-strike", direction: "toTarget", right: 8, total: 10 },
      { minigame: "word-strike", direction: "toBase", right: 2, total: 3 },
      { minigame: "gap-guard", direction: null, right: 1, total: 2 },
    ]);
  });

  it("counts too slow answers as answers that weren't right", () => {
    const { lines } = whereLines([
      { minigame: "word-strike", direction: "toBase", outcome: "timeout" },
      { minigame: "word-strike", direction: "toBase", outcome: "correct" },
    ]);

    assert.deepEqual(lines, [
      { minigame: "word-strike", direction: "toBase", right: 1, total: 2 },
    ]);
  });

  it("marks a line 30 points or more below the best line as the weak spot", () => {
    const { weak } = whereLines([
      ...answers("word-strike", "toBase", 9, 1),
      ...answers("word-strike", "toTarget", 6, 4),
    ]);

    assert.deepEqual(weak, {
      minigame: "word-strike",
      direction: "toTarget",
      right: 6,
      total: 10,
    });
  });

  it("has no weak spot under 30 points below the best", () => {
    const { weak } = whereLines([
      ...answers("word-strike", "toBase", 9, 1),
      ...answers("word-strike", "toTarget", 7, 3),
    ]);

    assert.equal(weak, null);
  });

  it("needs 3 answers on both lines", () => {
    assert.equal(
      whereLines([
        ...answers("word-strike", "toBase", 9, 1),
        ...answers("gap-guard", null, 0, 2),
      ]).weak,
      null,
    );
    assert.equal(
      whereLines([
        ...answers("word-strike", "toBase", 2, 0),
        ...answers("gap-guard", null, 0, 5),
      ]).weak,
      null,
    );
  });

  it("marks at most one weak spot, the lowest", () => {
    const { weak } = whereLines([
      ...answers("word-strike", "toBase", 10, 0),
      ...answers("word-strike", "toTarget", 5, 5),
      ...answers("gap-guard", null, 1, 4),
    ]);

    assert.equal(weak?.minigame, "gap-guard");
  });

  it("is empty with no answers", () => {
    assert.deepEqual(whereLines([]), { lines: [], weak: null });
  });
});
