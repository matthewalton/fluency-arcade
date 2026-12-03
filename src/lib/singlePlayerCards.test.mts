/**
 * Unit tests for the Single player area's cards: Listening only with a voice,
 * and the card it opens on.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { activeCardIndex, singlePlayerCards } from "./singlePlayerCards.ts";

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
