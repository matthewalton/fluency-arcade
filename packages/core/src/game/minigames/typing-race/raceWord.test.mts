/**
 * Unit tests for how Typing race judges and marks one typed word.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isRightWord, splitTyped, wordMarks } from "./raceWord.ts";

describe("a finished word", () => {
  it("is right only when it matches the shown word exactly", () => {
    assert.equal(isRightWord("décimo", "décimo"), true);
    assert.equal(isRightWord("한국어", "한국어"), true);
  });

  it("is wrong with a missing accent, a capital or punctuation", () => {
    assert.equal(isRightWord("décimo", "decimo"), false);
    assert.equal(isRightWord("Vivo", "vivo"), false);
    assert.equal(isRightWord("llave?", "llave"), false);
    assert.equal(isRightWord("¿Dónde", "Dónde"), false);
  });

  it("is wrong with extra characters past its end", () => {
    assert.equal(isRightWord("sol", "sols"), false);
  });

  it("matches an accent typed as a combining mark", () => {
    assert.equal(isRightWord("décimo", "décimo"), true);
  });
});

describe("the marks on the current word", () => {
  it("marks typed letters right or wrong, and the rest still to type", () => {
    assert.deepEqual(wordMarks("llave", "lla", ""), [
      { ch: "l", mark: "right" },
      { ch: "l", mark: "right" },
      { ch: "a", mark: "right" },
      { ch: "v", mark: "todo" },
      { ch: "e", mark: "todo" },
    ]);
    assert.deepEqual(
      wordMarks("llave", "llb", "").map((m) => m.mark),
      ["right", "right", "wrong", "todo", "todo"],
    );
  });

  it("shows extra characters past the word's end as wrong, after it", () => {
    assert.deepEqual(wordMarks("sol", "solar", "").slice(3), [
      { ch: "a", mark: "extra" },
      { ch: "r", mark: "extra" },
    ]);
  });

  it("shows a syllable being composed in its place, not judged", () => {
    assert.deepEqual(wordMarks("한국어", "하", "하"), [
      { ch: "하", mark: "composing" },
      { ch: "국", mark: "todo" },
      { ch: "어", mark: "todo" },
    ]);
    assert.deepEqual(
      wordMarks("한국어", "한구", "구").map((m) => m.mark),
      ["right", "composing", "todo"],
    );
  });

  it("judges a syllable once it is composed", () => {
    assert.deepEqual(
      wordMarks("한국어", "한구", "").map((m) => m.mark),
      ["right", "wrong", "todo"],
    );
  });
});

describe("splitting what is in the input", () => {
  it("finishes the word before a space and keeps what follows", () => {
    assert.deepEqual(splitTyped("sol ", ""), { finished: ["sol"], rest: "" });
    assert.deepEqual(splitTyped("sol lu", ""), {
      finished: ["sol"],
      rest: "lu",
    });
  });

  it("finishes nothing on a space with no word typed", () => {
    assert.deepEqual(splitTyped(" ", ""), { finished: [], rest: "" });
    assert.deepEqual(splitTyped("sol  ", ""), {
      finished: ["sol"],
      rest: "",
    });
  });

  it("finishes nothing while a syllable is being composed", () => {
    assert.deepEqual(splitTyped("학교 하", "하"), {
      finished: [],
      rest: "학교 하",
    });
  });
});
