/**
 * Unit tests for Stik's hub tip: which tip the coach gives from the stats.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type HubStats, hubTip } from "./coachTip.ts";

/** Day 20790 since 1970-01-01, a multiple of 2, 3 and 6. */
const TODAY = "2026-12-03";
const TOMORROW = "2026-12-04";

/** A pack with no word notes. */
const NO_NOTES: ReadonlyMap<string, string> = new Map();

/** An account that has played and has nothing else worth a tip. */
const PLAYED: HubStats = {
  played: true,
  missedThisWeek: null,
  streak: null,
  best: null,
  gotDown: null,
  untried: null,
  weakerDirection: null,
  slow: null,
};

/** Every tip in the rotation applies. */
const ALL: HubStats = {
  ...PLAYED,
  missedThisWeek: { itemId: "이기다.to-win", count: 4 },
  best: { minigameId: "word-strike", score: 16 },
  gotDown: { itemId: "먹다.to-eat", count: 4 },
  untried: "listening",
  weakerDirection: "toTarget",
  slow: { itemId: "기다리다.to-wait", medianMs: 6400 },
};

const kind = (stats: HubStats, day = TODAY, seed = 0) =>
  hubTip(stats, day, NO_NOTES, seed).kind;

describe("hubTip", () => {
  it("asks a guest to sign in", () => {
    assert.deepEqual(hubTip(null, TODAY, NO_NOTES, 0), { kind: "guest" });
  });

  it("welcomes an account with no rounds yet in this pack", () => {
    assert.equal(kind({ ...ALL, played: false }), "welcome");
  });

  it("warns a streak is at risk before anything else", () => {
    assert.deepEqual(
      hubTip(
        { ...ALL, streak: { lastDay: "2026-12-02", current: 5 } },
        TODAY,
        NO_NOTES,
        0,
      ),
      { kind: "streak", days: 5 },
    );
  });

  it("leaves a streak alone once today's daily is done or the streak is over", () => {
    for (const lastDay of ["2026-12-03", "2026-12-01"]) {
      assert.equal(
        kind({ ...PLAYED, streak: { lastDay, current: 5 } }),
        "nudge",
      );
    }
  });

  it("names the word missed most this week, with its note", () => {
    const notes = new Map([
      ["이기다.to-win", "이기다 is to win; to lose is 지다."],
    ]);

    assert.deepEqual(
      hubTip(
        { ...PLAYED, missedThisWeek: { itemId: "이기다.to-win", count: 4 } },
        TODAY,
        notes,
        0,
      ),
      {
        kind: "missed",
        itemId: "이기다.to-win",
        count: 4,
        note: "이기다 is to win; to lose is 지다.",
      },
    );
  });

  it("celebrates a word got down, with its note", () => {
    const notes = new Map([["먹다.to-eat", "먹다 is to eat."]]);

    assert.deepEqual(
      hubTip(
        { ...PLAYED, gotDown: { itemId: "먹다.to-eat", count: 1 } },
        TODAY,
        notes,
        0,
      ),
      {
        kind: "gotDown",
        itemId: "먹다.to-eat",
        count: 1,
        note: "먹다 is to eat.",
      },
    );
  });

  it("suggests a minigame not tried yet", () => {
    assert.deepEqual(
      hubTip({ ...PLAYED, untried: "listening" }, TODAY, NO_NOTES, 0),
      { kind: "untried", minigameId: "listening" },
    );
  });

  it("points at the weaker direction", () => {
    assert.deepEqual(
      hubTip({ ...PLAYED, weakerDirection: "toBase" }, TODAY, NO_NOTES, 0),
      { kind: "direction", weaker: "toBase" },
    );
  });

  it("names a slow word in whole seconds, with its note", () => {
    assert.deepEqual(
      hubTip(
        { ...PLAYED, slow: { itemId: "기다리다.to-wait", medianMs: 6400 } },
        TODAY,
        NO_NOTES,
        0,
      ),
      { kind: "slow", itemId: "기다리다.to-wait", seconds: 6, note: null },
    );
  });

  it("points at the best score", () => {
    assert.deepEqual(
      hubTip(
        { ...PLAYED, best: { minigameId: "word-strike", score: 16 } },
        TODAY,
        NO_NOTES,
        0,
      ),
      { kind: "best", minigameId: "word-strike", score: 16 },
    );
  });

  it("gives the general nudge when the stats hold nothing to say", () => {
    assert.equal(kind(PLAYED), "nudge");
  });

  it("picks by the day plus the account's seed, in a fixed order", () => {
    assert.equal(kind(ALL, TODAY, 0), "missed");
    assert.equal(kind(ALL, TODAY, 1), "gotDown");
    assert.equal(kind(ALL, TODAY, 5), "best");
    assert.equal(kind(ALL, TOMORROW, 0), "gotDown");
  });

  it("gives each tip that applies once in as many days, never the same two days running", () => {
    const days = ["2026-12-03", "2026-12-04", "2026-12-05"];
    const three: HubStats = {
      ...PLAYED,
      gotDown: ALL.gotDown,
      weakerDirection: ALL.weakerDirection,
      slow: ALL.slow,
    };
    const kinds = days.map((d) => kind(three, d, 7));

    assert.equal(new Set(kinds).size, 3);

    const two: HubStats = { ...PLAYED, untried: "gap-guard", best: ALL.best };

    assert.notEqual(kind(two, TODAY, 7), kind(two, TOMORROW, 7));
  });
});
