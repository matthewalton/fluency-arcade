/**
 * Unit tests for what each change of Typing race's input does: the wrong
 * keyboard's catch, when more text is dealt, and a miss as the review shows it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RACE } from "../../../config/game.ts";
import type { LanguagePack } from "../../../packs/types.ts";
import { initialRace, raceReducer, type RaceState } from "./race.ts";
import { missMeaning, runsLow, typedInput, typedLetters } from "./raceInput.ts";
import type { RacePiece } from "./raceText.ts";

describe("a change of the input", () => {
  it("passes a word still being typed through, saying nothing of the keyboard", () => {
    assert.deepEqual(typedInput("gat", "", "hangul"), {
      value: "gat",
      keyboard: null,
    });
  });

  it("keeps a word finished on the wrong keyboard unfinished, and catches it", () => {
    assert.deepEqual(typedInput("gato ", "", "hangul"), {
      value: "gato",
      keyboard: "wrong",
    });
  });

  it("finishes a word typed on the right keyboard", () => {
    assert.deepEqual(typedInput("한국어 ", "", "hangul"), {
      value: "한국어 ",
      keyboard: "right",
    });
    // Latin needs no keyboard of its own.
    assert.deepEqual(typedInput("gato ", "", "latin"), {
      value: "gato ",
      keyboard: "right",
    });
  });

  it("finishes nothing while a syllable is being composed", () => {
    assert.deepEqual(typedInput("gato ", "o", "hangul"), {
      value: "gato ",
      keyboard: null,
    });
  });
});

const piece = (n: number): RacePiece => ({
  itemId: `w${String(n)}`,
  promptId: `w${String(n)}`,
  words: ["sol"],
});

/** A run with this many words dealt and this many of them finished. */
function runWith(dealt: number, finished: number): RaceState {
  let state = raceReducer(
    { ...initialRace(), phase: "countdown" },
    {
      type: "start",
      pieces: Array.from({ length: dealt }, (_, i) => piece(i)),
      at: 0,
    },
  );

  for (let i = 0; i < finished; i++) {
    state = raceReducer(state, {
      type: "input",
      value: "sol ",
      composing: "",
      at: 10 + i,
    });
  }

  return state;
}

describe("dealing more text", () => {
  const half = RACE.wordsAhead / 2;

  it("isn't needed while half a deal's words are still ahead", () => {
    assert.equal(runsLow(runWith(RACE.wordsAhead, half), "so", ""), false);
  });

  it("is needed once fewer are, counting the words this change finishes", () => {
    assert.equal(runsLow(runWith(RACE.wordsAhead, half + 1), "so", ""), true);
    assert.equal(runsLow(runWith(RACE.wordsAhead, half), "sol ", ""), true);
  });
});

describe("a mistyped word in the review", () => {
  it("marks each typed letter right or wrong against the shown word", () => {
    assert.deepEqual(typedLetters("sol", "sal"), [
      { ch: "s", right: true },
      { ch: "a", right: false },
      { ch: "l", right: true },
    ]);
  });

  it("marks letters typed past the word's end wrong", () => {
    assert.deepEqual(typedLetters("no", "nop").at(-1), {
      ch: "p",
      right: false,
    });
  });

  const pack = {
    words: [
      {
        kind: "word",
        id: "w1",
        tier: 1,
        target: "sol",
        base: ["sun", "sunshine", "daylight", "star"],
      },
    ],
    grammar: [],
  } as unknown as LanguagePack;
  const miss = (p: Partial<RacePiece>) => ({
    shown: "sol",
    typed: "sal",
    piece: { itemId: "w1", promptId: "w1", words: ["sol"], ...p },
  });

  it("means its word item's first three meanings", () => {
    assert.equal(missMeaning(pack, miss({})), "sun / sunshine / daylight");
  });

  it("means its sentence's translation", () => {
    assert.equal(
      missMeaning(pack, miss({ translation: "The sun is out." })),
      "The sun is out.",
    );
  });
});
