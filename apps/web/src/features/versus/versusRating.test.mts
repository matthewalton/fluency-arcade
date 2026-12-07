/**
 * Unit tests for the Versus rating (#398): how a rated match moves each
 * account's rating in its pack.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ratingsAfter } from "./versusRating.ts";

const match = (
  winner: "p1" | "p2" | null,
  p1UserId: string | null = "a",
  p2UserId: string | null = "b",
) => ({ p1UserId, p2UserId, winner });

describe("ratingsAfter", () => {
  it("starts both accounts at 1200 and moves them by K 32", () => {
    assert.deepEqual(ratingsAfter(match("p1"), new Map()), [
      { userId: "a", rating: 1216, matches: 1 },
      { userId: "b", rating: 1184, matches: 1 },
    ]);
  });

  it("works both new ratings out from the ratings before the match", () => {
    const before = new Map([
      ["a", { rating: 1200, matches: 5 }],
      ["b", { rating: 1400, matches: 5 }],
    ]);

    assert.deepEqual(ratingsAfter(match("p1"), before), [
      { userId: "a", rating: 1224, matches: 6 },
      { userId: "b", rating: 1376, matches: 6 },
    ]);
  });

  it("scores a Typing race tie as half a win", () => {
    const before = new Map([["b", { rating: 1400, matches: 3 }]]);

    assert.deepEqual(ratingsAfter(match(null), before), [
      { userId: "a", rating: 1208, matches: 1 },
      { userId: "b", rating: 1392, matches: 4 },
    ]);
  });

  it("moves by K 16 after an account's first 20 rated matches", () => {
    const before = new Map([
      ["a", { rating: 1200, matches: 19 }],
      ["b", { rating: 1200, matches: 20 }],
    ]);

    assert.deepEqual(ratingsAfter(match("p2"), before), [
      { userId: "a", rating: 1184, matches: 20 },
      { userId: "b", rating: 1208, matches: 21 },
    ]);
  });

  it("moves only the remaining account, against 1200, when a seat's account was deleted", () => {
    const before = new Map([["b", { rating: 1300, matches: 2 }]]);

    assert.deepEqual(ratingsAfter(match("p2", null, "b"), before), [
      { userId: "b", rating: 1312, matches: 3 },
    ]);
  });

  it("rates nothing when one account sat in both seats", () => {
    assert.deepEqual(ratingsAfter(match("p1", "a", "a"), new Map()), []);
  });
});
