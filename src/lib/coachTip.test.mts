/**
 * Unit tests for Stik's hub tip: which tip the coach gives from the stats.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type HubStats, hubTip } from "./coachTip.ts";

const TODAY = "2026-12-03";

/** An account that has played and has nothing else worth a tip. */
const PLAYED: HubStats = {
  played: true,
  missedThisWeek: null,
  streak: null,
  best: null,
};

describe("hubTip", () => {
  it("asks a guest to sign in", () => {
    assert.deepEqual(hubTip(null, TODAY), { kind: "guest" });
  });

  it("welcomes an account with no rounds yet in this pack", () => {
    assert.deepEqual(hubTip({ ...PLAYED, played: false }, TODAY), {
      kind: "welcome",
    });
  });

  it("names the word missed most this week, before anything else", () => {
    assert.deepEqual(
      hubTip(
        {
          played: true,
          missedThisWeek: { itemId: "이기다.to-win", count: 4 },
          streak: { lastDay: "2026-12-02", current: 5 },
          best: { minigameId: "word-strike", score: 16 },
        },
        TODAY,
      ),
      { kind: "missed", itemId: "이기다.to-win", count: 4 },
    );
  });

  it("warns a streak is at risk when the daily was last done yesterday", () => {
    assert.deepEqual(
      hubTip(
        {
          ...PLAYED,
          streak: { lastDay: "2026-12-02", current: 5 },
          best: { minigameId: "word-strike", score: 16 },
        },
        TODAY,
      ),
      { kind: "streak", days: 5 },
    );
  });

  it("leaves a streak alone once today's daily is done or the streak is over", () => {
    for (const lastDay of ["2026-12-03", "2026-12-01"]) {
      assert.deepEqual(
        hubTip({ ...PLAYED, streak: { lastDay, current: 5 } }, TODAY).kind,
        "nudge",
      );
    }
  });

  it("points at the best score when there is nothing more pressing", () => {
    assert.deepEqual(
      hubTip(
        { ...PLAYED, best: { minigameId: "word-strike", score: 16 } },
        TODAY,
      ),
      { kind: "best", minigameId: "word-strike", score: 16 },
    );
  });

  it("gives the general nudge when the stats hold nothing to say", () => {
    assert.deepEqual(hubTip(PLAYED, TODAY), { kind: "nudge" });
  });
});
