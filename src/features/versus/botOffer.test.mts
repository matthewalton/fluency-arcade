/**
 * Unit tests for PLAY A BOT's bot game (#397).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { botOfferHref } from "./botOffer.ts";

describe("botOfferHref", () => {
  const search = (href: string) =>
    new URLSearchParams(href.slice(href.indexOf("?") + 1));

  it("opens the bot game that matches the searched difficulty", () => {
    const bots = (["easy", "normal", "hard"] as const).map((difficulty) =>
      search(
        botOfferHref({
          minigame: "gap-guard",
          random: null,
          direction: "toTarget",
          difficulty,
        }),
      ).get("bot"),
    );

    assert.deepEqual(bots, ["pip", "dash", "sage"]);
  });

  it("keeps the game and Word Strike direction", () => {
    const href = botOfferHref({
      minigame: "word-strike",
      random: null,
      direction: "toBase",
      difficulty: "normal",
    });

    assert.ok(href.startsWith("/versus/bot?"));
    assert.equal(search(href).get("game"), "word-strike");
    assert.equal(search(href).get("direction"), "toBase");
    assert.equal(search(href).get("random"), null);
  });

  it("keeps RANDOM's ticked games", () => {
    const href = botOfferHref({
      minigame: "gap-guard",
      random: ["word-strike", "gap-guard"],
      direction: "toTarget",
      difficulty: "hard",
    });

    assert.equal(search(href).get("random"), "word-strike,gap-guard");
  });
});
