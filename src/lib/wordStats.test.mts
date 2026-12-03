/**
 * Unit tests for the word stats the browser fetches for an opened Wordbook row.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isWordStats, wordStatsUrl } from "./wordStats.ts";

describe("isWordStats", () => {
  it("takes the route's stats, with or without an average", () => {
    assert.equal(
      isWordStats({
        rightInARow: 2,
        averageMs: 1800,
        wrongAnswers: [{ given: "gata", kind: "toBase", count: 1 }],
      }),
      true,
    );
    assert.equal(
      isWordStats({ rightInARow: 0, averageMs: null, wrongAnswers: [] }),
      true,
    );
  });

  it("refuses anything else", () => {
    for (const v of [
      null,
      "stats",
      {},
      { rightInARow: "2", averageMs: null, wrongAnswers: [] },
      { rightInARow: 2, averageMs: "fast", wrongAnswers: [] },
      { rightInARow: 2, averageMs: null, wrongAnswers: [{ given: 1 }] },
    ]) {
      assert.equal(isWordStats(v), false);
    }
  });
});

describe("wordStatsUrl", () => {
  it("names the pack and the word in the path, escaped", () => {
    assert.equal(
      wordStatsUrl("ko-en", "사람.person"),
      "/api/packs/ko-en/words/%EC%82%AC%EB%9E%8C.person/stats",
    );
  });
});
