/**
 * Unit tests for the Single player area's cards: Listening only with a voice,
 * and the card it opens on.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  activeCardIndex,
  cardArrowMove,
  singlePlayerCards,
} from "./singlePlayerCards.ts";

const voice = (lang: string) => ({ lang, localService: true, name: lang });

describe("singlePlayerCards", () => {
  const minigames = [
    { id: "word-strike" },
    { id: "multiple-choice" },
    { id: "listening" },
  ];

  it("keeps Listening, last, when the pack's language has a voice", () => {
    assert.deepEqual(
      singlePlayerCards(minigames, [voice("es-ES")], "es").map((m) => m.id),
      ["word-strike", "multiple-choice", "listening"],
    );
  });

  it("leaves Listening out while the voices are not known yet", () => {
    assert.deepEqual(
      singlePlayerCards(minigames, null, "es").map((m) => m.id),
      ["word-strike", "multiple-choice"],
    );
  });

  it("leaves Listening out when no voice speaks the language", () => {
    assert.deepEqual(
      singlePlayerCards(minigames, [voice("en-US")], "ko").map((m) => m.id),
      ["word-strike", "multiple-choice"],
    );
  });
});

describe("activeCardIndex", () => {
  const cards = [{ id: "word-strike" }, { id: "multiple-choice" }];

  it("opens on the remembered card", () => {
    assert.equal(activeCardIndex(cards, "multiple-choice"), 1);
  });

  it("opens on the first card when the remembered one is not there (Listening with no voice)", () => {
    assert.equal(activeCardIndex(cards, "listening"), 0);
  });
});

describe("cardArrowMove", () => {
  const desk = { desktop: true, usesDifficulty: true };
  const carousel = { desktop: false, usesDifficulty: true };

  it("on a desktop, up and down move along the minigames in the side list", () => {
    assert.deepEqual(cardArrowMove("ArrowDown", desk), { card: 1 });
    assert.deepEqual(cardArrowMove("ArrowUp", desk), { card: -1 });
  });

  it("on a desktop, left and right change the difficulty, right harder", () => {
    assert.deepEqual(cardArrowMove("ArrowRight", desk), { difficulty: 1 });
    assert.deepEqual(cardArrowMove("ArrowLeft", desk), { difficulty: -1 });
  });

  it("on a desktop, left and right do nothing for a minigame without a difficulty", () => {
    const noDifficulty = { desktop: true, usesDifficulty: false };

    assert.equal(cardArrowMove("ArrowRight", noDifficulty), undefined);
    assert.deepEqual(cardArrowMove("ArrowDown", noDifficulty), { card: 1 });
  });

  it("in the carousel, left and right move cards and up and down do nothing", () => {
    assert.deepEqual(cardArrowMove("ArrowRight", carousel), { card: 1 });
    assert.deepEqual(cardArrowMove("ArrowLeft", carousel), { card: -1 });
    assert.equal(cardArrowMove("ArrowUp", carousel), undefined);
    assert.equal(cardArrowMove("ArrowDown", carousel), undefined);
  });

  it("ignores every other key", () => {
    assert.equal(cardArrowMove("Enter", desk), undefined);
  });
});
