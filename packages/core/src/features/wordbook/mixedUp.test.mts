/**
 * Unit tests for naming the pack item a wrong answer belongs to (MIXED UP WITH).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadPack } from "../../packs/index.ts";
import { mixedUpWith } from "./mixedUp.ts";

const ko = await loadPack("ko-en");
const fr = await loadPack("fr-en");

describe("mixedUpWith", () => {
  it("names the item whose target word was typed, by its meaning", () => {
    const named = mixedUpWith(ko, "만지다.touch", {
      given: "이기다",
      kind: "toTarget",
      count: 3,
    });

    assert.equal(named?.text, "to win");
    assert.equal(named.lang, "en");
  });

  it("names the item whose meaning was typed, by its target word", () => {
    assert.equal(
      mixedUpWith(ko, "이기다.win", {
        given: "To Touch",
        kind: "toBase",
        count: 1,
      })?.text,
      "만지다",
    );
  });

  it("matches ignoring case and accents", () => {
    assert.equal(
      mixedUpWith(fr, "le-chien.dog", {
        given: "LE CAFE",
        kind: "toTarget",
        count: 1,
      })?.text,
      "coffee",
    );
  });

  it("is null for an answer no other item accepts, or one the item itself accepts", () => {
    assert.equal(
      mixedUpWith(ko, "만지다.touch", {
        given: "바나나우유",
        kind: "toTarget",
        count: 1,
      }),
      null,
    );
    assert.equal(
      mixedUpWith(fr, "le-café.coffee", {
        given: "le cafe",
        kind: "toTarget",
        count: 1,
      }),
      null,
    );
  });

  it("is null for prompt kinds that aren't a translation", () => {
    assert.equal(
      mixedUpWith(ko, "만지다.touch", {
        given: "이기다",
        kind: "typing",
        count: 1,
      }),
      null,
    );
  });
});
