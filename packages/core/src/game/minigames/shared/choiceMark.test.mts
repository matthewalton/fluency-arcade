/**
 * Unit tests for how a choice minigame's options are marked once a round resolved.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Outcome, Round } from "../../types.ts";
import { choiceMark } from "./choiceMark.ts";

const round = { reveal: { text: "como" } } as Round;

const outcome = (given?: string): Outcome => ({
  loser: given === "como" ? "rival" : "you",
  reason: given === "como" ? "correct" : given ? "wrong" : "timeout",
  points: 0,
  stageCleared: false,
  comeback: false,
  gameOver: false,
  given,
});

describe("choiceMark", () => {
  it("marks nothing while the round is open", () => {
    assert.equal(choiceMark("como", round, null), undefined);
  });

  it("marks the right pick right", () => {
    assert.equal(choiceMark("como", round, outcome("como")), "right");
    assert.equal(choiceMark("comes", round, outcome("como")), undefined);
  });

  it("marks a wrong pick wrong and reveals the answer", () => {
    assert.equal(choiceMark("comes", round, outcome("comes")), "wrong");
    assert.equal(choiceMark("como", round, outcome("comes")), "reveal");
    assert.equal(choiceMark("come", round, outcome("comes")), undefined);
  });

  it("reveals the answer when the fuse ran out", () => {
    assert.equal(choiceMark("como", round, outcome()), "reveal");
  });
});
