/**
 * Unit tests for a BY GAME row's name, shared by the web and the mobile app (#601).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { gameWayText } from "./wayText.ts";

/** A translator that shows the key and its values, so a test reads which text was picked. */
const t = (key: string, values?: Record<string, string>) =>
  values
    ? `${key}(${Object.entries(values)
        .map(([k, v]) => `${k}=${v}`)
        .join(",")})`
    : key;

const meta = { target: { name: "Korean" }, base: { name: "English" } };

describe("gameWayText", () => {
  it("names a game with the language its direction is answered in", () => {
    assert.equal(
      gameWayText(t, meta, { minigame: "word-strike", direction: "toBase" }),
      "wordbook.gameWay(game=modes.word-strike,direction=wordbook.toLanguage(language=English))",
    );
    assert.equal(
      gameWayText(t, meta, { minigame: "word-strike", direction: "toTarget" }),
      "wordbook.gameWay(game=modes.word-strike,direction=wordbook.toLanguage(language=Korean))",
    );
  });

  it("names a game with no direction by the game alone", () => {
    assert.equal(
      gameWayText(t, meta, { minigame: "gap-guard", direction: null }),
      "modes.gap-guard",
    );
  });

  it("names Wordbies and the Arena by their titles, and an unknown id by itself", () => {
    assert.equal(
      gameWayText(t, meta, { minigame: "wordbies", direction: null }),
      "wordbies.title",
    );
    assert.equal(
      gameWayText(t, meta, { minigame: "arena", direction: null }),
      "arena.title",
    );
    assert.equal(
      gameWayText(t, meta, { minigame: "old-game", direction: null }),
      "old-game",
    );
  });
});
