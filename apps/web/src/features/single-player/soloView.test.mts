/**
 * Unit tests for the solo screen's view: the menu, or a duel and its run.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { soloView } from "./soloView.ts";

const menu = { minigameId: "strike", duel: null };

describe("soloView", () => {
  it("starts the first run of the minigame played from the menu", () => {
    assert.deepEqual(soloView(menu, { type: "play", minigameId: "gap" }), {
      minigameId: "gap",
      duel: { run: 1 },
    });
  });

  it("counts the run up when a duel is played again, so it starts fresh", () => {
    const duel = { minigameId: "gap", duel: { run: 3 } };

    assert.deepEqual(soloView(duel, { type: "play", minigameId: "strike" }), {
      minigameId: "strike",
      duel: { run: 4 },
    });
  });

  it("keeps a practice duel's way and items", () => {
    const practice = { direction: "toBase" as const, itemIds: ["a", "b"] };

    assert.deepEqual(
      soloView(menu, { type: "play", minigameId: "gap", practice }),
      { minigameId: "gap", duel: { run: 1, practice } },
    );
  });

  it("stays on the menu when a practice has nothing left to ask", () => {
    const practice = { direction: "toBase" as const, itemIds: [] };

    assert.equal(
      soloView(menu, { type: "play", minigameId: "gap", practice }),
      menu,
    );
  });

  it("goes back to the menu with the last minigame kept", () => {
    const duel = { minigameId: "gap", duel: { run: 2 } };

    assert.deepEqual(soloView(duel, { type: "menu" }), {
      minigameId: "gap",
      duel: null,
    });
  });

  it("drops a practice duel from an earlier visit back to the menu", () => {
    const practice = { direction: "toTarget" as const, itemIds: ["a"] };
    const earlier = { minigameId: "gap", duel: { run: 1, practice } };

    assert.deepEqual(soloView(earlier, { type: "newVisit" }), {
      minigameId: "gap",
      duel: null,
    });
  });

  it("keeps an ordinary duel or the menu on a new visit", () => {
    const duel = { minigameId: "gap", duel: { run: 2 } };

    assert.equal(soloView(duel, { type: "newVisit" }), duel);
    assert.equal(soloView(menu, { type: "newVisit" }), menu);
  });

  it("shows a minigame's card on the menu when a hub tip opens it", () => {
    assert.deepEqual(
      soloView(
        { minigameId: "strike", duel: { run: 2 } },
        { type: "show", minigameId: "listening" },
      ),
      { minigameId: "listening", duel: null },
    );
  });
});
