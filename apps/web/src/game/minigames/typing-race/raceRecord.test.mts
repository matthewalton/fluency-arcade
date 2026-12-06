/**
 * Unit tests for what a Typing race run puts in word history.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES } from "@fluency-arcade/core/config/game";
import {
  initialRace,
  type RaceAction,
  raceReducer,
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import type { RacePiece } from "@fluency-arcade/core/game/minigames/typing-race/raceText";

import { raceRecord } from "./raceRecord.ts";

const word = (id: string, text: string): RacePiece => ({
  itemId: id,
  promptId: id,
  words: [text],
});

const run = (state: RaceState, ...actions: RaceAction[]) =>
  actions.reduce(raceReducer, state);

/** A run started at 1000 ms on these pieces. */
function started(pieces: RacePiece[]): RaceState {
  const ticks = Array.from({ length: RULES.countdownFrom }, (): RaceAction => ({
    type: "tick",
  }));

  return run(initialRace(), { type: "countdown" }, ...ticks, {
    type: "start",
    pieces,
    at: 1000,
  });
}

const type = (value: string, at: number): RaceAction => ({
  type: "input",
  value,
  composing: "",
  at,
});

const WORDS = [word("w1", "사과"), word("w2", "학교"), word("w3", "친구")];

describe("the run in word history", () => {
  it("is one duel: score the WPM, stage 1, a round per finished piece", () => {
    const state = run(
      started(WORDS),
      { type: "loadBest", best: null },
      type("사과 핚교 ", 1500),
      { type: "timeUp" },
    );

    assert.deepEqual(raceRecord("id-1", "ko-en", state, 61_000), {
      id: "id-1",
      packId: "ko-en",
      minigameId: "typing-race",
      direction: null,
      mode: "solo",
      score: raceScore(state).wpm,
      stageReached: 1,
      durationMs: 60_000,
      rounds: [
        {
          itemId: "w1",
          promptId: "w1",
          promptKind: "typing",
          outcome: "correct",
          given: "사과",
          answerMs: 0,
          stage: 1,
          atMs: 500,
        },
        {
          itemId: "w2",
          promptId: "w2",
          promptKind: "typing",
          outcome: "wrong",
          given: "핚교",
          answerMs: 0,
          stage: 1,
          atMs: 500,
        },
      ],
    });
  });

  it("keeps no more than the clock's time, however late it is sent", () => {
    const state = run(started(WORDS), type("사과 ", 1500));

    assert.equal(raceRecord("id", "ko-en", state, 999_999).durationMs, 60_000);
  });
});
