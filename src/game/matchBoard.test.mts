/**
 * Unit tests for pairings made on a Matching pairs board, picks made while
 * earlier pairs animate included.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES } from "../config/game.ts";
import { duelReducer, type DuelState, initialDuel } from "./duel.ts";
import { pickRound, type TileSide, tileState } from "./matchBoard.ts";
import type { MatchBoard, Round } from "./types.ts";

const lang = { lang: "xx", dir: "ltr" as const };
const pair = (itemId: string) => ({
  itemId,
  tier: 1,
  word: { ...lang, text: itemId },
  meaning: { ...lang, text: `${itemId}!` },
});
const board: MatchBoard = {
  id: "1",
  pairs: [pair("a"), pair("b"), pair("c")],
  tiles: [],
  locked: [],
};
const dealt: Round = {
  itemId: "a",
  promptId: "a",
  tier: 1,
  promptKind: "matchToBase",
  hint: "",
  prompt: pair("a").word,
  accepted: ["a!"],
  reveal: pair("a").meaning,
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
  board,
};

function playing(): DuelState {
  const countdown = duelReducer(
    initialDuel(dealt, { minigame: "matching-pairs" }),
    { type: "countdown" },
  );

  return duelReducer(countdown, { type: "start", round: dealt, at: 0 });
}

/** Pairs the word tile of `word` with the meaning tile of `meaning`, as the controller does. */
function make(
  state: DuelState,
  word: string,
  meaning: string,
  at: number,
): DuelState {
  const right = word === meaning;

  return duelReducer(state, {
    type: "resolve",
    round: pickRound(state.round, word),
    loser: right ? "rival" : "you",
    reason: right ? "correct" : "wrong",
    given: `${meaning}!`,
    at,
  });
}

const stateOf = (s: DuelState, itemId: string, side: TileSide) => {
  assert.ok(s.round.board, "the round has a board");

  return tileState(
    s.round.board,
    s.animating,
    s.outcome?.reason === "timeout",
    itemId,
    side,
  );
};

describe("a pick made while a pair animates", () => {
  it("registers, and both pairs are scored and logged", () => {
    const first = make(playing(), "a", "a", 100);

    assert.equal(first.phase, "playing");
    assert.equal(stateOf(first, "a", "word"), "right");
    assert.equal(stateOf(first, "b", "word"), "free");
    const second = make(first, "b", "b", 150);

    assert.deepEqual(
      second.rounds.map((r) => r.round.itemId),
      ["a", "b"],
    );
    assert.deepEqual(second.round.board?.locked, ["a", "b"]);
    assert.equal(second.round.itemId, "c");
    assert.equal(second.score, 30);
    assert.equal(second.animating.length, 2);
  });

  it("a right pair straight after a wrong one keeps the broken heart showing", () => {
    const wrong = make(playing(), "a", "b", 100);

    assert.equal(wrong.hearts.you, 2);
    assert.equal(stateOf(wrong, "a", "word"), "wrong");
    assert.equal(stateOf(wrong, "b", "meaning"), "wrong");
    assert.equal(stateOf(wrong, "b", "word"), "free");
    const right = make(wrong, "c", "c", 150);

    assert.equal(right.score, 10);
    assert.equal(right.hurtKey, wrong.fxKey);
    assert.equal(stateOf(right, "a", "word"), "wrong");
  });

  it("a tile still animating can't be counted again", () => {
    const wrong = make(playing(), "a", "b", 100);

    assert.equal(make(wrong, "a", "a", 150), wrong);
    assert.equal(make(wrong, "c", "b", 150), wrong);
    const right = make(playing(), "a", "a", 100);

    assert.equal(make(right, "a", "a", 150), right);
  });

  it("a pick made from a stale round keeps earlier pairs locked in", () => {
    const first = make(playing(), "a", "a", 100);
    const second = duelReducer(first, {
      type: "resolve",
      round: pickRound(dealt, "b"),
      loser: "rival",
      reason: "correct",
      given: "b!",
      at: 150,
    });

    assert.deepEqual(second.round.board?.locked, ["a", "b"]);
  });

  it("each pair stops animating on its own", () => {
    const two = make(make(playing(), "a", "b", 100), "c", "c", 150);

    assert.deepEqual(
      two.animating.map((a) => a.doneAt),
      [100 + RULES.hitPauseMs, 150 + RULES.hitPauseMs],
    );
    const one = duelReducer(two, {
      type: "pairDone",
      key: two.animating[0].key,
    });

    assert.equal(stateOf(one, "a", "word"), "free");
    assert.equal(stateOf(one, "c", "word"), "right");
    const none = duelReducer(one, {
      type: "pairDone",
      key: one.animating[0].key,
    });

    assert.equal(stateOf(none, "c", "word"), "gone");
    assert.equal(none.outcome, null);
  });
});

describe("the pair that ends a board", () => {
  it("is held with the outcome, while earlier pairs still finish", () => {
    const cleared = make(
      make(make(playing(), "a", "a", 1), "b", "b", 2),
      "c",
      "c",
      3,
    );

    assert.equal(cleared.phase, "resolving");
    assert.equal(cleared.outcome?.stageCleared, true);
    assert.equal(
      duelReducer(cleared, { type: "pairDone", key: cleared.fxKey }),
      cleared,
    );
    const earlier = duelReducer(cleared, {
      type: "pairDone",
      key: cleared.animating[0].key,
    });

    assert.equal(stateOf(earlier, "a", "word"), "gone");
    assert.equal(stateOf(earlier, "c", "word"), "right");
  });

  it("breaking the last heart ends the duel", () => {
    const over = make(
      { ...playing(), hearts: { you: 1, rival: 3 } },
      "a",
      "b",
      1,
    );

    assert.equal(over.phase, "resolving");
    assert.equal(over.outcome?.gameOver, true);
  });

  it("a fuse that runs out greys what is left, a wrong pair still animating included", () => {
    const over = duelReducer(make(playing(), "a", "b", 1), {
      type: "resolve",
      loser: "you",
      reason: "timeout",
      at: 2,
    });

    assert.equal(over.phase, "resolving");
    assert.equal(stateOf(over, "a", "word"), "dead");
    assert.equal(stateOf(over, "c", "word"), "dead");
  });
});
