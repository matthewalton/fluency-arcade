/**
 * Unit tests for the Versus game grid's cards: one per versus minigame plus
 * RANDOM, and RANDOM's ticks on them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { VERSUS_MINIGAME_IDS } from "@fluency-arcade/core/game/minigames/shared/ids";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { dealableHere, gameCards, pressPick, toggleTick } from "./gameCards.ts";

const all = () => true;

describe("gameCards", () => {
  it("has one card per versus minigame, in the versus list's order, then RANDOM", () => {
    const cards = gameCards({
      pick: "word-strike",
      ticked: [],
      dealable: all,
    });

    assert.deepEqual(
      cards.map((c) => c.pick),
      [...VERSUS_MINIGAME_IDS, "random"],
    );
  });

  it("selects the picked game alone, with no tick boxes shown", () => {
    const cards = gameCards({
      pick: "gap-guard",
      ticked: ["word-strike", "gap-guard"],
      dealable: all,
    });

    assert.deepEqual(
      cards.map((c) => [c.pick, c.on, c.tick]),
      [
        ["word-strike", false, "hidden"],
        ["gap-guard", true, "hidden"],
        ["multiple-choice", false, "hidden"],
        ["sentence-building", false, "hidden"],
        ["matching-pairs", false, "hidden"],
        ["typing-race", false, "hidden"],
        ["listening", false, "hidden"],
        ["random", false, "hidden"],
      ],
    );
  });

  it("with RANDOM picked, shows a tick box on every game card, ticked for the games it draws from", () => {
    const cards = gameCards({
      pick: "random",
      ticked: ["word-strike", "multiple-choice"],
      dealable: all,
    });

    assert.deepEqual(
      cards.map((c) => [c.pick, c.on, c.tick]),
      [
        ["word-strike", false, "on"],
        ["gap-guard", false, "off"],
        ["multiple-choice", false, "on"],
        ["sentence-building", false, "off"],
        ["matching-pairs", false, "off"],
        ["typing-race", false, "off"],
        ["listening", false, "off"],
        ["random", true, "hidden"],
      ],
    );
  });

  it("greys a game that can't deal, and RANDOM once fewer than two games can", () => {
    const noGaps = gameCards({
      pick: "random",
      ticked: ["word-strike", "multiple-choice"],
      dealable: (m) => m !== "gap-guard",
    });
    const onlyWords = gameCards({
      pick: "word-strike",
      ticked: [],
      dealable: (m) => m === "word-strike",
    });

    assert.deepEqual(
      noGaps.map((c) => [c.pick, c.disabled]),
      [
        ["word-strike", false],
        ["gap-guard", true],
        ["multiple-choice", false],
        ["sentence-building", false],
        ["matching-pairs", false],
        ["typing-race", false],
        ["listening", false],
        ["random", false],
      ],
    );
    assert.deepEqual(
      onlyWords.map((c) => [c.pick, c.disabled]),
      [
        ["word-strike", false],
        ["gap-guard", true],
        ["multiple-choice", true],
        ["sentence-building", true],
        ["matching-pairs", true],
        ["typing-race", true],
        ["listening", true],
        ["random", true],
      ],
    );
  });
});

describe("gameCards in a browser with no voice for the pack's language", () => {
  it("still shows LISTENING's card, greyed, so every game shows on first paint", () => {
    const cards = gameCards({
      pick: "word-strike",
      ticked: [],
      dealable: (m) => m !== "listening",
    });

    assert.deepEqual(
      cards.map((c) => [c.pick, c.disabled]),
      [
        ["word-strike", false],
        ["gap-guard", false],
        ["multiple-choice", false],
        ["sentence-building", false],
        ["matching-pairs", false],
        ["typing-race", false],
        ["listening", true],
        ["random", false],
      ],
    );
  });
});

const pack = await loadPack("ko-en");

describe("dealableHere: what this browser offers", () => {
  const room = {
    direction: "toTarget",
    difficulty: "easy",
    raceText: "words",
  } as const;

  it("offers Listening only with a voice for the pack's language", () => {
    assert.equal(dealableHere(pack, room, true)("listening"), true);
    assert.equal(dealableHere(pack, room, false)("listening"), false);
    assert.equal(dealableHere(pack, room, false)("multiple-choice"), true);
  });

  it("greys a game with nothing to deal", () => {
    const noGaps = { ...pack, gaps: [] };

    assert.equal(dealableHere(noGaps, room, true)("gap-guard"), false);
  });

  it("takes every game to be dealable until the pack's content loads", () => {
    assert.equal(dealableHere(null, room, true)("gap-guard"), true);
    assert.equal(dealableHere(null, room, false)("listening"), false);
  });
});

describe("toggleTick", () => {
  it("ticks a game, keeping the versus list's order", () => {
    assert.deepEqual(
      toggleTick(["word-strike", "multiple-choice"], "gap-guard"),
      ["word-strike", "gap-guard", "multiple-choice"],
    );
  });

  it("unticks a game while two others stay ticked", () => {
    assert.deepEqual(
      toggleTick(["word-strike", "gap-guard", "multiple-choice"], "gap-guard"),
      ["word-strike", "multiple-choice"],
    );
  });

  it("refuses to untick one of the last two", () => {
    assert.equal(toggleTick(["word-strike", "gap-guard"], "gap-guard"), null);
  });
});

describe("pressPick", () => {
  it("picks a pressed game, leaving RANDOM", () => {
    assert.deepEqual(
      pressPick({ game: "word-strike", random: false }, "gap-guard"),
      { game: "gap-guard", random: false },
    );
  });

  it("picks RANDOM, keeping the game picked before", () => {
    assert.deepEqual(
      pressPick({ game: "gap-guard", random: false }, "random"),
      { game: "gap-guard", random: true },
    );
  });

  it("goes back to the game picked before when RANDOM is pressed again", () => {
    assert.deepEqual(pressPick({ game: "gap-guard", random: true }, "random"), {
      game: "gap-guard",
      random: false,
    });
  });
});
