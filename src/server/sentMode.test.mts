/**
 * Unit tests for the modes a browser may send to word history (#452): a
 * solo duel or a bot game, never versus, and a bot game keeps no score, is
 * never a daily challenge, and says which bot it was and how it ended (#451).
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

const solo = { mode: "solo", score: 120 } as const;
const bot = { mode: "bot", score: 0, bot: "pip", botResult: "won" } as const;

describe("fitsMode", () => {
  it("keeps a solo duel's score and daily challenge", () => {
    assert.equal(fitsMode({ ...solo, daily: { day: "2026-12-06" } }), true);
  });

  it("keeps a bot game with no score and no daily challenge", () => {
    assert.equal(fitsMode({ ...bot, daily: null }), true);
    assert.equal(fitsMode(bot), true);
  });

  it("turns down a bot game with a score", () => {
    assert.equal(fitsMode({ ...bot, score: 1 }), false);
  });

  it("turns down a bot game sent as a daily challenge", () => {
    assert.equal(fitsMode({ ...bot, daily: { day: "2026-12-06" } }), false);
  });

  it("keeps a bot game's bot and result", () => {
    assert.equal(fitsMode({ ...bot, bot: "blitz", botResult: "drawn" }), true);
  });

  it("turns down a bot game without its bot or its result", () => {
    assert.equal(fitsMode({ ...bot, bot: null }), false);
    assert.equal(fitsMode({ ...bot, botResult: undefined }), false);
  });

  it("turns down a bot or a result on a solo duel", () => {
    assert.equal(fitsMode({ ...solo, bot: "pip" }), false);
    assert.equal(fitsMode({ ...solo, botResult: "lost" }), false);
  });
});
