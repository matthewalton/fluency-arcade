/**
 * Unit tests for the bot's face: which expression it shows at each moment
 * of a bot game.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Phase, Side } from "../../game/types.ts";
import { botExpression } from "./botExpression.ts";

const at = (
  phase: Phase,
  loser: Side | null = null,
  botOut = false,
  botHearts = 3,
) => botExpression({ phase, loser, botOut, botHearts });

describe("botExpression", () => {
  it("thinks while the round is open and it is still in", () => {
    assert.equal(at("countdown"), "idle");
    assert.equal(at("playing"), "idle");
  });

  it("is pleased when it took the round, annoyed when you did", () => {
    assert.equal(at("resolving", "you"), "pleased");
    assert.equal(at("resolving", "rival"), "annoyed");
  });

  it("is annoyed once it answered wrong", () => {
    assert.equal(at("playing", null, true), "annoyed");
    assert.equal(at("resolving", null, true), "annoyed");
    assert.equal(at("resolving", null, false), "idle");
  });

  it("is out at game over when it lost, pleased when it won", () => {
    assert.equal(at("gameOver", "rival", false, 0), "out");
    assert.equal(at("gameOver", "you", false, 2), "pleased");
  });
});
