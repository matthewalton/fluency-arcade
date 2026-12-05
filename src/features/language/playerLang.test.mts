/**
 * Unit tests for the player language: the account's saved one, else the
 * browser's `Accept-Language`, else the default interface language.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fitsPlayerLang, playerLangOf } from "./playerLang.ts";

describe("playerLangOf", () => {
  it("is Korean for a Korean browser", () => {
    assert.equal(playerLangOf(null, "ko-KR,ko;q=0.9,en-US;q=0.8"), "ko");
  });

  it("is English for a language without interface text, or no header", () => {
    assert.equal(playerLangOf(null, "es-ES,es;q=0.9"), "en");
    assert.equal(playerLangOf(null, null), "en");
    assert.equal(playerLangOf(null, ""), "en");
    assert.equal(playerLangOf(null, "*"), "en");
  });

  it("takes the highest-ranked language that has interface text", () => {
    assert.equal(playerLangOf(null, "es-ES,es;q=0.9,ko;q=0.5,en;q=0.4"), "ko");
    assert.equal(playerLangOf(null, "en;q=0.3, ko-KR;q=0.8"), "ko");
    assert.equal(playerLangOf(null, "KO"), "ko");
    assert.equal(playerLangOf(null, "ko;q=0,en"), "en");
  });

  it("keeps the browser's order for equal ranks", () => {
    assert.equal(playerLangOf(null, "en-GB, ko"), "en");
  });

  it("is the account's saved language over the browser's", () => {
    assert.equal(playerLangOf("ko", "en-US"), "ko");
    assert.equal(playerLangOf("en", "ko-KR"), "en");
  });

  it("ignores a saved value that isn't a player language", () => {
    assert.equal(playerLangOf("xx", "ko-KR"), "ko");
  });
});

describe("fitsPlayerLang", () => {
  it("is true for a pack taught from the player language", () => {
    assert.equal(fitsPlayerLang("en-ko", "ko"), true);
    assert.equal(fitsPlayerLang("fr-en", "en"), true);
  });

  it("is false for another base language, or no pack chosen yet", () => {
    assert.equal(fitsPlayerLang("ko-en", "ko"), false);
    assert.equal(fitsPlayerLang("en-ko", "en"), false);
    assert.equal(fitsPlayerLang(null, "en"), false);
  });
});
