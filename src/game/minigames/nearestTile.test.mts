/**
 * Unit tests for moving between Matching pairs tiles with the arrow keys.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { arrowStep, nearestTile } from "./nearestTile.ts";

describe("arrowStep", () => {
  it("turns each arrow key into a step on screen", () => {
    assert.deepEqual(arrowStep("ArrowLeft"), [-1, 0]);
    assert.deepEqual(arrowStep("ArrowRight"), [1, 0]);
    assert.deepEqual(arrowStep("ArrowUp"), [0, -1]);
    assert.deepEqual(arrowStep("ArrowDown"), [0, 1]);
  });

  it("ignores every other key", () => {
    assert.equal(arrowStep("Enter"), undefined);
    assert.equal(arrowStep("a"), undefined);
  });
});

describe("nearestTile", () => {
  // Two columns of two tiles, as a board lays them out.
  const topLeft = { x: 0, y: 0 };
  const topRight = { x: 100, y: 0 };
  const bottomLeft = { x: 0, y: 50 };
  const bottomRight = { x: 100, y: 50 };
  const grid = [topLeft, topRight, bottomLeft, bottomRight];
  const others = (here: { x: number; y: number }) =>
    grid.filter((tile) => tile !== here);

  it("moves to the tile beside it", () => {
    assert.equal(nearestTile([1, 0], topLeft, others(topLeft)), topRight);
    assert.equal(nearestTile([-1, 0], topRight, others(topRight)), topLeft);
  });

  it("moves to the nearest tile above or below", () => {
    assert.equal(nearestTile([0, 1], topLeft, others(topLeft)), bottomLeft);
    assert.equal(
      nearestTile([0, -1], bottomRight, others(bottomRight)),
      topRight,
    );
  });

  it("stays put at the edge of the board", () => {
    assert.equal(nearestTile([-1, 0], topLeft, others(topLeft)), undefined);
    assert.equal(nearestTile([0, -1], topLeft, others(topLeft)), undefined);
  });

  it("moves sideways only to a tile more beside than above or below", () => {
    const farBelow = { x: 100, y: 200 };

    assert.equal(nearestTile([1, 0], topLeft, [farBelow]), undefined);
  });
});
