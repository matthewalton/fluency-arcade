/**
 * Unit tests for the duel reducer's Gauntlet path: hearts per mode, rounds
 * survived as the score, a board as one round, and each round's start band.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fuseForStage } from "../config/game.ts";
import { duelReducer, type DuelState, initialDuel } from "./duel.ts";
import { type GauntletMode, newRun } from "./gauntlet.ts";
import type { MatchBoard, Round } from "./types.ts";

const lang = { lang: "xx", dir: "ltr" as const };
const word: Round = {
  itemId: "w",
  promptId: "w",
  tier: 2,
  promptKind: "toTarget",
  hint: "",
  prompt: { ...lang, text: "w" },
  accepted: ["w!"],
  reveal: { ...lang, text: "w!" },
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
};
const pair = (itemId: string) => ({
  itemId,
  tier: 1,
  word: { ...lang, text: itemId },
  meaning: { ...lang, text: `${itemId}!` },
});
const board: MatchBoard = {
  id: "1",
  pairs: [pair("a"), pair("b")],
  tiles: [],
  locked: [],
};
const boardRound: Round = {
  ...word,
  itemId: "a",
  promptId: "a",
  promptKind: "matchToTarget",
  board,
};

function playing(mode: GauntletMode, round: Round = word): DuelState {
  const countdown = duelReducer(
    { ...initialDuel(word, { gauntlet: newRun(mode) }), best: 2 },
    { type: "countdown" },
  );

  return duelReducer(countdown, {
    type: "start",
    round,
    game: round.board ? "matching-pairs" : "word-strike",
    at: 0,
  });
}

const answer = (state: DuelState, right: boolean, given?: string) =>
  duelReducer(state, {
    type: "resolve",
    loser: right ? "rival" : "you",
    reason: right ? "correct" : "wrong",
    given,
    at: 5,
  });

describe("a Gauntlet run's hearts", () => {
  it("starts NORMAL with 3 hearts and ULTRA with 1", () => {
    assert.equal(playing("normal").hearts.you, 3);
    assert.equal(playing("normal").maxHearts, 3);
    assert.equal(playing("ultra").hearts.you, 1);
    assert.equal(playing("ultra").maxHearts, 1);
  });

  it("ends ULTRA on the first miss", () => {
    const after = answer(playing("ultra"), false);

    assert.equal(after.hearts.you, 0);
    assert.equal(after.outcome?.gameOver, true);
  });

  it("keeps NORMAL going after a miss", () => {
    const after = answer(playing("normal"), false);

    assert.equal(after.hearts.you, 2);
    assert.equal(after.outcome?.gameOver, false);
  });
});

describe("a Gauntlet run's rounds", () => {
  it("shows the first round's start band, with its number and game", () => {
    const state = playing("normal");

    assert.deepEqual(state.gauntlet, {
      mode: "normal",
      round: 1,
      game: "word-strike",
      intro: true,
    });
  });

  it("takes the band away when the intro is done", () => {
    const state = duelReducer(playing("normal"), {
      type: "introDone",
      at: 3,
    });

    assert.equal(state.gauntlet?.intro, false);
    assert.equal(state.roundShownAt, 3);
  });

  it("scores one for each round survived, with no points, combo or stage", () => {
    const after = answer(playing("normal"), true);

    assert.equal(after.score, 1);
    assert.equal(after.combo, 0);
    assert.ok(after.outcome);
    assert.equal(after.outcome.points, 0);
    assert.equal(after.outcome.stageCleared, false);
  });

  it("logs each round with the game that dealt it", () => {
    assert.equal(answer(playing("normal"), true).rounds[0].game, "word-strike");
  });

  it("deals the next round with its own game and band, at the same fuse and stage", () => {
    const resolved = answer(playing("normal"), true);
    const next = duelReducer(resolved, {
      type: "next",
      round: word,
      game: "gap-guard",
      at: 9,
    });

    assert.deepEqual(next.gauntlet, {
      mode: "normal",
      round: 2,
      game: "gap-guard",
      intro: true,
    });
    assert.equal(next.stage, 1);
    assert.equal(next.fuseMs, fuseForStage(1));
  });

  it("starts again from round 1 with full hearts and the best kept", () => {
    let state = answer(playing("ultra"), false);

    state = duelReducer(state, { type: "gameOver" });
    state = duelReducer(state, { type: "countdown" });

    assert.equal(state.gauntlet?.round, 0);
    assert.equal(state.hearts.you, 1);
    assert.equal(state.score, 0);
    assert.equal(state.best, 2);
  });

  it("marks a new best when the run beats the best", () => {
    let state = playing("normal");

    for (const right of [true, true, true, false, false]) {
      state = answer(state, right);
      state = duelReducer(state, {
        type: "next",
        round: word,
        game: "gap-guard",
        at: 9,
      });
    }

    state = answer(state, false);

    assert.equal(state.outcome?.gameOver, true);
    assert.equal(state.score, 3);
    assert.equal(state.newBest, true);
  });
});

describe("a Gauntlet board", () => {
  it("goes on after a right pair, without scoring", () => {
    const after = answer(playing("normal", boardRound), true, "a!");

    assert.equal(after.phase, "playing");
    assert.equal(after.score, 0);
  });

  it("is one round survived once its last pair is made", () => {
    const last = answer(playing("normal", boardRound), true, "a!");
    const cleared = duelReducer(last, {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      given: "b!",
      round: { ...boardRound, itemId: "b", promptId: "b" },
      at: 6,
    });

    assert.equal(cleared.phase, "resolving");
    assert.equal(cleared.score, 1);
    assert.equal(cleared.outcome?.stageCleared, false);
  });

  it("ends on a wrong pair, breaking a heart", () => {
    const after = answer(playing("normal", boardRound), false, "b!");

    assert.equal(after.phase, "resolving");
    assert.equal(after.hearts.you, 2);
  });
});
