/**
 * Unit tests for spotting an answer typed on the wrong keyboard.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isWrongScript, needsOwnKeyboard } from "./script.ts";

describe("isWrongScript", () => {
  it("catches Latin letters typed for a Hangul answer", () => {
    assert.equal(isWrongScript("gamsahamnida", "hangul"), true);
    assert.equal(isWrongScript(" Hello ", "hangul"), true);
  });

  it("lets Hangul, mixed and empty text through", () => {
    assert.equal(isWrongScript("감사합니다", "hangul"), false);
    assert.equal(isWrongScript("ㄱ", "hangul"), false);
    assert.equal(isWrongScript("TV 보다", "hangul"), false);
    assert.equal(isWrongScript("", "hangul"), false);
    assert.equal(isWrongScript("  ", "hangul"), false);
  });

  it("lets text with no letters through", () => {
    assert.equal(isWrongScript("123", "hangul"), false);
  });

  it("catches romaji typed for a Japanese answer", () => {
    assert.equal(isWrongScript("neko", "japanese"), true);
    assert.equal(isWrongScript("taberu", "japanese"), true);
  });

  it("lets hiragana, katakana, kanji and mixed text through for a Japanese answer", () => {
    assert.equal(isWrongScript("ねこ", "japanese"), false);
    assert.equal(isWrongScript("コーヒー", "japanese"), false);
    assert.equal(isWrongScript("猫", "japanese"), false);
    assert.equal(isWrongScript("食べる", "japanese"), false);
    assert.equal(isWrongScript("Tシャツ", "japanese"), false);
  });

  it("catches pinyin typed for a Han answer, and lets Han through", () => {
    assert.equal(isWrongScript("nihao", "han"), true);
    assert.equal(isWrongScript("你好", "han"), false);
    assert.equal(isWrongScript("ねこ", "han"), true);
  });

  it("never catches anything for a Latin answer", () => {
    assert.equal(isWrongScript("감사합니다", "latin"), false);
    assert.equal(isWrongScript("hello", "latin"), false);
  });
});

describe("needsOwnKeyboard", () => {
  it("is true for every script but Latin", () => {
    assert.equal(needsOwnKeyboard("hangul"), true);
    assert.equal(needsOwnKeyboard("japanese"), true);
    assert.equal(needsOwnKeyboard("han"), true);
    assert.equal(needsOwnKeyboard("latin"), false);
  });
});
