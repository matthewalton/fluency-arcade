/**
 * Unit tests for Arena's rules (#418): the Arena rating's change and
 * matchmaking's window.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Reason } from "@fluency-arcade/core/game/types";

import {
  arenaFuseMs,
  arenaHearts,
  arenaLoser,
  arenaRatingAfter,
  nearestRival,
  searchWindow,
} from "./arenaRules.ts";

describe("arenaRatingAfter", () => {
  it("moves a new account by K 32", () => {
    assert.equal(arenaRatingAfter(1200, 1200, true, 0), 1216);
    assert.equal(arenaRatingAfter(1200, 1200, false, 19), 1184);
  });

  it("moves by K 16 from the 21st match in the pack", () => {
    assert.equal(arenaRatingAfter(1200, 1200, true, 20), 1208);
    assert.equal(arenaRatingAfter(1200, 1200, false, 57), 1192);
  });

  it("moves an upset further than an expected win", () => {
    // Expected score of 1400 against 1200 is 0.7597.
    assert.equal(arenaRatingAfter(1400, 1200, true, 30), 1404);
    assert.equal(arenaRatingAfter(1200, 1400, true, 30), 1212);
  });
});

describe("searchWindow", () => {
  it("pairs within 100 at first, widening by 50 every 5 seconds", () => {
    assert.equal(searchWindow(0), 100);
    assert.equal(searchWindow(4_999), 100);
    assert.equal(searchWindow(5_000), 150);
    assert.equal(searchWindow(21_000), 300);
  });
});

describe("nearestRival", () => {
  const now = new Date("2026-12-07T12:00:30Z");
  const since = (s: number) => new Date(now.getTime() - s * 1000);
  const me = { rating: 1200, since: now };

  it("picks the waiting player nearest in rating within the window", () => {
    const waiting = [
      { id: "a", rating: 1290, since: since(1) },
      { id: "b", rating: 1150, since: since(1) },
      { id: "c", rating: 1210, since: since(1) },
    ];

    assert.equal(nearestRival(me, waiting, now)?.id, "c");
  });

  it("finds nobody outside the window", () => {
    assert.equal(
      nearestRival(me, [{ id: "a", rating: 1350, since: since(1) }], now),
      null,
    );
  });

  it("uses the wider window of the two, so a long wait reaches further", () => {
    // Waiting 10 s: their window is 200.
    assert.equal(
      nearestRival(me, [{ id: "a", rating: 1390, since: since(10) }], now)?.id,
      "a",
    );
    // The searcher's own wait counts the same way.
    assert.equal(
      nearestRival(
        { rating: 1200, since: since(10) },
        [{ id: "a", rating: 1010, since: now }],
        now,
      )?.id,
      "a",
    );
  });

  it("breaks a tie with whoever has waited longest", () => {
    const waiting = [
      { id: "new", rating: 1250, since: since(1) },
      { id: "old", rating: 1150, since: since(3) },
    ];

    assert.equal(nearestRival(me, waiting, now)?.id, "old");
  });
});

describe("arenaHearts", () => {
  it("starts each player on 3 and breaks one per miss or timeout", () => {
    assert.deepEqual(arenaHearts([]), { p1: 3, p2: 3 });
    assert.deepEqual(
      arenaHearts([
        { seat: "p1", outcome: "correct" },
        { seat: "p1", outcome: "wrong" },
        { seat: "p2", outcome: "timeout" },
        { seat: "p2", outcome: "wrong" },
        { seat: "p2", outcome: null },
      ]),
      { p1: 2, p2: 1 },
    );
  });
});

describe("arenaLoser", () => {
  /** A decided challenge: `outcome` at `at` seconds (a timeout breaks at its deadline). */
  const broke = (seat: "p1" | "p2", outcome: Reason, at: number) => ({
    seat,
    outcome,
    deadline: new Date(at * 1000),
    // Fuses are ended by whichever request comes next, so later than the deadline.
    resolvedAt: new Date((outcome === "timeout" ? at + 9 : at) * 1000),
  });

  it("is the player out of hearts, or nobody yet", () => {
    const two = [broke("p1", "wrong", 1), broke("p1", "wrong", 2)];

    assert.equal(arenaLoser(two), null);
    assert.equal(arenaLoser([...two, broke("p2", "correct", 3)]), null);
    assert.equal(arenaLoser([...two, broke("p1", "timeout", 3)]), "p1");
  });

  it("when both run out of hearts at once, is the one whose last heart broke first", () => {
    // PLAYER 2's last fuse ran out at 30s, PLAYER 1's last miss came at 31s:
    // one request ends both, but PLAYER 2 was out first.
    const rounds = [
      broke("p1", "wrong", 10),
      broke("p1", "wrong", 20),
      broke("p1", "wrong", 31),
      broke("p2", "timeout", 12),
      broke("p2", "timeout", 22),
      broke("p2", "timeout", 30),
    ];

    assert.equal(arenaLoser(rounds), "p2");
  });
});

describe("arenaFuseMs", () => {
  it("starts each format on its solo fuse", () => {
    assert.equal(arenaFuseMs("word-strike", 0, false), 9_000);
    assert.equal(arenaFuseMs("sentence-building", 0, false), 15_000);
  });

  it("shortens by the solo step for every heart either player has lost, down to the floor", () => {
    assert.equal(arenaFuseMs("multiple-choice", 2, false), 5_000);
    assert.equal(arenaFuseMs("multiple-choice", 5, false), 3_000);
  });

  it("gives a 3-pair board one fuse built from Matching pairs' round fuse", () => {
    // Half of 10 s per pair.
    assert.equal(arenaFuseMs("matching-pairs", 0, false), 15_000);
  });

  it("leaves 60% of the fuse when a Rush landed on the challenge", () => {
    assert.equal(arenaFuseMs("word-strike", 0, true), 5_400);
    assert.equal(arenaFuseMs("matching-pairs", 0, true), 9_000);
  });
});
