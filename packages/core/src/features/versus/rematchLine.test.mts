/**
 * Unit tests for the line beside REMATCH at versus game over.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { rematchLine } from "./rematchLine.ts";

describe("rematchLine", () => {
  it("waits for the rival once this player has asked", () => {
    assert.equal(
      rematchLine({ asked: true, rivalAsked: true, changed: "game" }),
      "versus.waitingForRival",
    );
  });

  it("says the rival wants a rematch", () => {
    assert.equal(
      rematchLine({ asked: false, rivalAsked: true, changed: null }),
      "versus.rivalWantsRematch",
    );
  });

  it("tells what PLAYER 1 changed, when nobody has asked", () => {
    assert.equal(
      rematchLine({ asked: false, rivalAsked: false, changed: "game" }),
      "versus.changedGame",
    );
    assert.equal(
      rematchLine({ asked: false, rivalAsked: false, changed: "settings" }),
      "versus.changedSettings",
    );
  });

  it("has no line otherwise", () => {
    assert.equal(
      rematchLine({ asked: false, rivalAsked: false, changed: null }),
      null,
    );
  });
});
