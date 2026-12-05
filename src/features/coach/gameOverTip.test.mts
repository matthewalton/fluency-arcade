/**
 * Unit tests for Stik's tip at game over: which tip the coach gives about the
 * game just played.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type GameOverGame, gameOverTip } from "./gameOverTip.ts";

const right = (itemId: string) => ({ itemId, right: true });
const miss = (itemId: string) => ({ itemId, right: false });

/** A solo game with no new best, not a daily challenge. */
const game = (rounds: GameOverGame["rounds"]): GameOverGame => ({
  rounds,
  newBest: false,
  daily: null,
});

describe("gameOverTip for a guest", () => {
  it("asks a guest with no miss to sign in", () => {
    assert.deepEqual(gameOverTip(game([right("a")]), null), { kind: "guest" });
  });
});

describe("gameOverTip: a guest's missed word", () => {
  it("names the word a guest missed last this game", () => {
    assert.deepEqual(
      gameOverTip(game([miss("a"), right("b"), miss("c")]), null),
      { kind: "guestMissed", itemId: "c" },
    );
  });
});

describe("gameOverTip for an account", () => {
  it("names the word missed last this game, missed for the first time", () => {
    assert.deepEqual(gameOverTip(game([miss("a"), miss("b")]), {}), {
      kind: "missed",
      itemId: "b",
    });
  });

  it("names a word missed in an earlier game", () => {
    // The totals are read before this game is saved, so they hold earlier games only.
    assert.deepEqual(gameOverTip(game([miss("a")]), { a: 1 }), {
      kind: "missedAgain",
      itemId: "a",
    });
  });

  it("names the word missed most before this game, before this game's last miss", () => {
    // b was missed twice before this game, a once; c only now.
    assert.deepEqual(
      gameOverTip(game([miss("a"), miss("b"), miss("b"), miss("c")]), {
        a: 1,
        b: 2,
      }),
      { kind: "missedAgain", itemId: "b" },
    );
  });

  it("breaks a tie between words missed before by the later miss", () => {
    assert.deepEqual(
      gameOverTip(game([miss("a"), miss("b"), right("c")]), { a: 2, b: 2 }),
      { kind: "missedAgain", itemId: "b" },
    );
  });

  it("dates a word's tie by its latest miss this game", () => {
    assert.deepEqual(
      gameOverTip(game([miss("b"), miss("a"), miss("b")]), { a: 1, b: 1 }),
      { kind: "missedAgain", itemId: "b" },
    );
  });

  it("takes a word missing from the totals as missed for the first time", () => {
    // Offline: the totals didn't load.
    assert.deepEqual(gameOverTip(game([miss("a")]), {}), {
      kind: "missed",
      itemId: "a",
    });
  });
});

describe("gameOverTip after a good game", () => {
  it("celebrates a new best, before any missed word, with the longest run", () => {
    assert.deepEqual(
      gameOverTip(
        {
          ...game([right("a"), right("b"), miss("c"), right("d"), miss("e")]),
          newBest: true,
        },
        { c: 5, e: 1 },
      ),
      { kind: "best", run: 2 },
    );
  });

  it("celebrates a daily challenge that counted, with its score and streak", () => {
    assert.deepEqual(
      gameOverTip(
        {
          ...game([right("a"), miss("b"), right("c")]),
          daily: { total: 3, streak: 4 },
        },
        { b: 3 },
      ),
      { kind: "daily", right: 2, total: 3, streak: 4 },
    );
  });

  it("never celebrates for a guest, who keeps neither", () => {
    assert.deepEqual(
      gameOverTip({ ...game([right("a")]), newBest: true }, null),
      { kind: "guest" },
    );
  });
});

describe("gameOverTip with nothing missed", () => {
  it("gives an account the general tip", () => {
    assert.deepEqual(gameOverTip(game([right("a")]), {}), {
      kind: "general",
    });
  });
});
