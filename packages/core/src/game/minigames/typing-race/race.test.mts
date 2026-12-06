/**
 * Unit tests for Typing race's rules: typing words against the clock, WPM
 * and accuracy, and what a run puts in the round log.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FUSE_SEGMENTS, RACE, RULES } from "../../../config/game.ts";
import { isKindOf, promptKindFor, wayOf } from "../shared/ids.ts";
import {
  clockText,
  initialRace,
  type RaceAction,
  raceReducer,
  raceScore,
  type RaceState,
  timeBarLit,
} from "./race.ts";
import { raceMisses, raceRecord, raceRounds } from "./raceRounds.ts";
import type { RacePiece } from "./raceText.ts";

const word = (id: string, text: string): RacePiece => ({
  itemId: id,
  promptId: id,
  words: [text],
});
const sentence = (id: string, item: string, text: string): RacePiece => ({
  itemId: item,
  promptId: id,
  words: text.split(" "),
  translation: `${id} meaning`,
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

const type = (value: string, at: number, composing = ""): RaceAction => ({
  type: "input",
  value,
  composing,
  at,
});

const WORDS = [
  word("w1", "사과"),
  word("w2", "학교"),
  word("w3", "친구"),
  word("w4", "바다"),
];

describe("a run", () => {
  it("opens on the ready screen and starts after the countdown", () => {
    const state = started(WORDS);

    assert.equal(initialRace().phase, "idle");
    assert.equal(state.phase, "playing");
    assert.deepEqual(
      state.words.map((w) => w.text),
      ["사과", "학교", "친구", "바다"],
    );
  });

  it("finishes a word on Space, even with mistakes, and moves on", () => {
    const state = run(started(WORDS), type("사과 ", 1500), type("핚교 ", 2500));

    assert.deepEqual(
      state.done.map((d) => [d.typed, d.right]),
      [
        ["사과", true],
        ["핚교", false],
      ],
    );
    assert.equal(state.typed, "");
  });

  it("finishes a word on Enter", () => {
    const state = run(started(WORDS), type("사과", 1500), {
      type: "enter",
      at: 1600,
    });

    assert.equal(state.done.length, 1);
    assert.equal(state.done[0].right, true);
  });

  it("finishes nothing on Space or Enter with nothing typed", () => {
    const state = run(started(WORDS), type(" ", 1500), {
      type: "enter",
      at: 1600,
    });

    assert.equal(state.done.length, 0);
  });

  it("doesn't finish a word while a syllable is being composed", () => {
    const composing = run(started(WORDS), type("사고", 1500, "고"), {
      type: "enter",
      at: 1550,
    });

    assert.equal(composing.done.length, 0);
    assert.equal(composing.composing, "고");

    const composed = run(composing, type("사과", 1600), type("사과 ", 1700));

    assert.equal(composed.done.length, 1);
    assert.equal(composed.done[0].right, true);
  });

  it("times each word from its first key to its Space", () => {
    const state = run(
      started(WORDS),
      type("사", 1200),
      type("사과", 1400),
      type("사과 ", 1900),
    );

    assert.equal(state.done[0].startedAt, 1200);
    assert.equal(state.done[0].endedAt, 1900);
  });

  it("ends when the clock runs out, dropping the word in progress", () => {
    const state = run(started(WORDS), type("사과 학", 1500), {
      type: "timeUp",
    });

    assert.equal(state.phase, "gameOver");
    assert.equal(state.done.length, 1);
    assert.equal(raceRounds(state).length, 1);
  });

  it("takes no typing after the clock's end", () => {
    const state = run(started(WORDS), type("사과 ", 1000 + RACE.runMs));

    assert.equal(state.done.length, 0);
  });

  it("adds words dealt later after the ones ahead", () => {
    const state = run(started(WORDS), {
      type: "deal",
      pieces: [word("w5", "하늘")],
    });

    assert.equal(state.words.at(-1)?.text, "하늘");
    assert.equal(state.words.at(-1)?.piece, 4);
  });

  it("plays again from a fresh countdown", () => {
    const over = run(started(WORDS), type("사과 ", 1500), { type: "timeUp" });
    const again = run(over, { type: "countdown" });

    assert.equal(again.phase, "countdown");
    assert.equal(again.done.length, 0);
  });
});

describe("the scores", () => {
  it("count whole words right per minute, and accuracy as right of finished", () => {
    const state = run(
      started(WORDS),
      type("사과 ", 1500),
      type("핚교 ", 2000),
      type("친구 ", 2500),
    );

    assert.deepEqual(raceScore(state), {
      right: 2,
      finished: 3,
      wpm: Math.round((2 * 60_000) / RACE.runMs),
      accuracy: 67,
    });
  });

  it("start at 0 WPM and 100% accuracy", () => {
    assert.deepEqual(raceScore(started(WORDS)), {
      right: 0,
      finished: 0,
      wpm: 0,
      accuracy: 100,
    });
  });

  it("make a new best only over an account's best", () => {
    const play = (best: number | null) =>
      run(
        started(WORDS),
        { type: "loadBest", best },
        type("사과 학교 ", 1500),
        { type: "timeUp" },
      );

    assert.equal(play(1).newBest, true);
    assert.equal(play(1).best, 2);
    assert.equal(play(2).newBest, false);
    assert.equal(play(null).newBest, false);
  });
});

describe("the round log", () => {
  it("has one round per finished word, with what was typed and its time", () => {
    const state = run(
      started(WORDS),
      type("사", 1200),
      type("사과 ", 1500),
      type("핚교 ", 2000),
    );

    assert.deepEqual(raceRounds(state), [
      {
        itemId: "w1",
        promptId: "w1",
        right: true,
        given: "사과",
        answerMs: 300,
        atMs: 500,
      },
      {
        itemId: "w2",
        promptId: "w2",
        right: false,
        given: "핚교",
        answerMs: 0,
        atMs: 1000,
      },
    ]);
  });

  it("counts a sentence once, under the item it tests, wrong if any word was", () => {
    const pieces = [
      sentence("g1", "llave", "¿Dónde está la llave?"),
      sentence("g2", "veo", "Yo no la veo."),
    ];
    const state = run(
      started(pieces),
      type("¿Dónde ", 1500),
      type("está la llave? ", 3000),
      type("Yo no ", 3500),
      type("la veo ", 4000),
    );
    const rounds = raceRounds(state);

    assert.equal(rounds.length, 2);
    assert.deepEqual(rounds[0], {
      itemId: "llave",
      promptId: "g1",
      right: true,
      given: "¿Dónde está la llave?",
      answerMs: 1500,
      atMs: 2000,
    });
    assert.equal(rounds[1].right, false);
    assert.equal(rounds[1].given, "Yo no la veo");
  });

  it("leaves out a sentence the clock cut off", () => {
    const pieces = [sentence("g1", "llave", "¿Dónde está la llave?")];
    const state = run(started(pieces), type("¿Dónde está ", 1500), {
      type: "timeUp",
    });

    assert.deepEqual(raceRounds(state), []);
  });
});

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

describe("the words to review", () => {
  it("are the mistyped words, each with what was typed and its piece", () => {
    const pieces = [word("w1", "사과"), sentence("g1", "llave", "la llave?")];
    const state = run(started(pieces), type("사과 la llave ", 1500));

    assert.deepEqual(raceMisses(state), [
      { shown: "llave?", typed: "llave", piece: pieces[1] },
    ]);
  });
});

describe("word history", () => {
  it("keeps a run's rounds under the typing prompt kind, with no direction", () => {
    assert.equal(promptKindFor("typing-race", "toTarget"), "typing");
    assert.ok(isKindOf("typing-race", null, "typing"));
    assert.ok(!isKindOf("typing-race", "toTarget", "typing"));
    assert.ok(!isKindOf("typing-race", null, "toTarget"));
    assert.deepEqual(wayOf("typing"), {
      minigame: "typing-race",
      direction: null,
    });
  });
});

describe("the time left", () => {
  it("reads as m:ss", () => {
    assert.equal(clockText(60), "1:00");
    assert.equal(clockText(13), "0:13");
    assert.equal(clockText(0), "0:00");
  });

  it("burns the time bar down a segment at a time, empty at 0", () => {
    assert.equal(timeBarLit(RACE.runMs), FUSE_SEGMENTS);
    assert.equal(timeBarLit(RACE.runMs - 1), FUSE_SEGMENTS);
    assert.equal(timeBarLit(1), 1);
    assert.equal(timeBarLit(0), 0);
  });
});
