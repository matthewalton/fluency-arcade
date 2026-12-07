/**
 * Unit tests for what an account's Typing race run saves (ADR 0008).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES } from "../../../config/game.ts";
import { initialRace, type RaceAction, raceReducer } from "./race.ts";
import { raceSave } from "./raceSave.ts";
import type { RacePiece } from "./raceText.ts";

const word = (id: string, text: string): RacePiece => ({
  itemId: id,
  promptId: id,
  words: [text],
});

const WORDS = [
  word("w1", "gato"),
  word("w2", "perro"),
  word("w3", "pez"),
  word("w4", "casa"),
];

/** A run on WORDS against this best, the player typing `typed` in it. */
function run(best: number | null, typed: string, ...end: RaceAction[]) {
  const ticks = Array.from({ length: RULES.countdownFrom }, (): RaceAction => ({
    type: "tick",
  }));

  const actions: RaceAction[] = [
    { type: "loadBest", best },
    { type: "countdown" },
    ...ticks,
    { type: "start", pieces: WORDS, at: 1000 },
    { type: "input", value: typed, composing: "", at: 2000 },
    ...end,
  ];

  return actions.reduce(raceReducer, initialRace());
}

const timeUp: RaceAction = { type: "timeUp" };

describe("raceSave", () => {
  it("reads a finished run's mistyped items before it is sent, in the order they were typed", () => {
    assert.deepEqual(raceSave(run(10, "gato pero pex ", timeUp)).readFirst, [
      "w2",
      "w3",
    ]);
  });

  it("reads nothing for a run with no mistyped word", () => {
    assert.deepEqual(raceSave(run(10, "gato perro ", timeUp)).readFirst, []);
  });

  it("offers a new best WPM as the account's best", () => {
    assert.equal(raceSave(run(1, "gato perro ", timeUp)).offerBest, true);
  });

  it("offers any WPM while the account's best is unknown", () => {
    assert.equal(raceSave(run(null, "gato ", timeUp)).offerBest, true);
  });

  it("doesn't offer a WPM below the best, or a run with no right word", () => {
    assert.equal(raceSave(run(5, "gato ", timeUp)).offerBest, false);
    assert.equal(raceSave(run(null, "gat ", timeUp)).offerBest, false);
  });

  it("only sends a run left before time's up", () => {
    assert.deepEqual(raceSave(run(null, "gato pero ")), {
      readFirst: [],
      offerBest: false,
    });
  });
});
