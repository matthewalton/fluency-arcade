/**
 * Unit tests for the modes a browser may send to word history (#452): a
 * solo duel or a bot game, never versus, and a bot game keeps no score and
 * is never a daily challenge.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fitsMode, SENT_MODES } from "./sentMode.ts";

describe("the modes a browser may send", () => {
  it("are solo and bot, never versus", () => {
    assert.deepEqual([...SENT_MODES], ["solo", "bot"]);
  });
});

describe("fitsMode", () => {
  it("keeps a solo duel's score and daily challenge", () => {
    assert.equal(
      fitsMode({ mode: "solo", score: 120, daily: { day: "2026-12-06" } }),
      true,
    );
  });

  it("keeps a bot game with no score and no daily challenge", () => {
    assert.equal(fitsMode({ mode: "bot", score: 0, daily: null }), true);
    assert.equal(fitsMode({ mode: "bot", score: 0 }), true);
  });

  it("turns down a bot game with a score", () => {
    assert.equal(fitsMode({ mode: "bot", score: 1, daily: null }), false);
  });

  it("turns down a bot game sent as a daily challenge", () => {
    assert.equal(
      fitsMode({ mode: "bot", score: 0, daily: { day: "2026-12-06" } }),
      false,
    );
  });
});
