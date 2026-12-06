/**
 * Unit tests for a Matching pairs board's fuse clock.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { boardClockId, clockFor } from "./boardClock.ts";

describe("clockFor", () => {
  it("starts a board's fuse when it is dealt", () => {
    assert.deepEqual(clockFor(null, "1", 1_000, 30_000), {
      boardId: "1",
      deadline: 31_000,
    });
  });

  it("keeps the same deadline when a pair locks in or is wrong, however much later", () => {
    const first = clockFor(null, "1", 1_000, 30_000);
    const afterRight = clockFor(first, "1", 6_000, 30_000);

    assert.equal(afterRight, first);
    assert.equal(clockFor(afterRight, "1", 9_000, 30_000).deadline, 31_000);
  });

  it("starts a fresh fuse for the next board", () => {
    const first = clockFor(null, "1", 1_000, 30_000);

    assert.deepEqual(clockFor(first, "2", 40_000, 27_000), {
      boardId: "2",
      deadline: 67_000,
    });
  });
});

describe("boardClockId", () => {
  it("is the board's id in a duel", () => {
    assert.equal(boardClockId("1", null), "1");
  });

  it("gives a Gauntlet board dealt in a later round a fresh fuse, though its draw numbers it the same", () => {
    // Each difficulty starts its own Matching pairs draw, which numbers its boards from "1".
    const easy = clockFor(null, boardClockId("1", 3), 1_000, 30_000);
    const normal = clockFor(easy, boardClockId("1", 11), 90_000, 30_000);

    assert.equal(normal.deadline, 120_000);
  });

  it("keeps one fuse for the whole board within its round", () => {
    const first = clockFor(null, boardClockId("1", 3), 1_000, 30_000);

    assert.equal(clockFor(first, boardClockId("1", 3), 6_000, 30_000), first);
  });
});
