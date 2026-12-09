/**
 * Unit tests for the letters a Wordbie's tag fills in as it nears Stik: none
 * for the first half of its walk, then one at a time, evenly, never the
 * whole word. An engine with no `Intl.Segmenter` (the mobile app's Hermes)
 * splits by code point instead.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Round } from "../../game/types.ts";
import type { Wordbie } from "./wordbies.ts";
import {
  graphemes,
  hintLetters,
  knockoutPoints,
  maskedAnswer,
} from "./wordbiesHints.ts";

/** A Wordbie carrying `answer`, setting off at 0 ms on a 10 s walk. */
const wordbie = (answer: string): Wordbie => {
  const round: Round = {
    itemId: answer,
    promptId: answer,
    promptKind: "toTarget",
    tier: 1,
    prompt: { text: "prompt", lang: "en", dir: "ltr" },
    accepted: [answer],
    reveal: { text: answer, lang: "ko", dir: "ltr" },
    answerLang: { code: "ko", dir: "ltr", script: "hangul", name: "Korean" },
  };

  return { id: 1, round, spawnAt: 0, walkMs: 10_000, tagLevel: 0 };
};

describe("hintLetters", () => {
  it("shows no letter for the first half of the walk", () => {
    assert.equal(hintLetters(wordbie("apple"), 0), 0);
    assert.equal(hintLetters(wordbie("apple"), 4_999), 0);
  });

  it("shows the first letter at half the walk", () => {
    assert.equal(hintLetters(wordbie("apple"), 5_000), 1);
  });

  it("fills the rest in evenly, the last still hidden at Stik", () => {
    // Five letters: four show, one every 1.25 s from half the walk.
    const w = wordbie("apple");

    assert.deepEqual(
      [6_249, 6_250, 7_500, 8_750, 9_999, 10_000].map((at) =>
        hintLetters(w, at),
      ),
      [1, 2, 3, 4, 4, 4],
    );
  });

  it("never shows the whole word, even past Stik", () => {
    assert.equal(hintLetters(wordbie("cat"), 20_000), 2);
  });

  it("never shows a letter of a one-letter answer", () => {
    assert.equal(hintLetters(wordbie("a"), 9_999), 0);
  });

  it("counts a Hangul syllable block as one letter", () => {
    // 사과: two letters, so only the first ever shows.
    assert.equal(hintLetters(wordbie("사과"), 9_999), 1);
  });

  it("counts letters only, not spaces or punctuation", () => {
    // "a b!": two letters.
    assert.equal(hintLetters(wordbie("a b!"), 9_999), 1);
  });
});

describe("maskedAnswer", () => {
  it("draws each letter not yet shown as _", () => {
    assert.equal(maskedAnswer("apple", 0), "_____");
    assert.equal(maskedAnswer("apple", 2), "ap___");
  });

  it("always shows spaces and punctuation", () => {
    assert.equal(maskedAnswer("ice cream!", 1), "i__ _____!");
  });

  it("masks by grapheme", () => {
    assert.equal(maskedAnswer("사과나무", 1), "사___");
    assert.equal(maskedAnswer("café", 3), "caf_");
  });
});

describe("knockoutPoints", () => {
  it("scores 1 before any letter shows", () => {
    assert.equal(knockoutPoints(wordbie("apple"), 4_999), 1);
  });

  it("scores 0 once a letter shows", () => {
    assert.equal(knockoutPoints(wordbie("apple"), 5_000), 0);
  });
});

describe("graphemes", () => {
  it("splits by grapheme where Intl.Segmenter exists", () => {
    assert.deepEqual(graphemes("e\u0301té"), ["e\u0301", "t", "é"]);
  });

  it("splits by code point with no Intl.Segmenter, as in Hermes", () => {
    assert.deepEqual(graphemes("한국어", null), ["한", "국", "어"]);
    assert.deepEqual(graphemes("妹妹", null), ["妹", "妹"]);
    assert.deepEqual(graphemes("café", null), ["c", "a", "f", "é"]);
  });
});
