/**
 * Unit tests for a Matching pairs board's fuse clock.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clockFor, sameBoard } from "./boardClock.ts";

describe("clockFor", () => {
  it("starts a board's fuse when it is dealt", () => {
    assert.deepEqual(clockFor(null, "1", 1_000, 30_000), { boardId: "1", deadline: 31_000 });
  });

  it("keeps the same deadline when a pair locks in or is wrong, however much later", () => {
    const first = clockFor(null, "1", 1_000, 30_000);
    const afterRight = clockFor(first, "1", 6_000, 30_000);
    assert.equal(afterRight, first);
    assert.equal(clockFor(afterRight, "1", 9_000, 30_000).deadline, 31_000);
  });

  it("starts a fresh fuse for the next board", () => {
    const first = clockFor(null, "1", 1_000, 30_000);
    assert.deepEqual(clockFor(first, "2", 40_000, 27_000), { boardId: "2", deadline: 67_000 });
  });
});

describe("sameBoard", () => {
  it("is true for the next pair on the board, false for a new board or another minigame", () => {
    assert.ok(sameBoard({ board: { id: "1" } }, { board: { id: "1" } }));
    assert.ok(!sameBoard({ board: { id: "1" } }, { board: { id: "2" } }));
    assert.ok(!sameBoard({}, {}));
    assert.ok(!sameBoard({ board: { id: "1" } }, {}));
  });
});
