/**
 * Unit tests for the Wordbook cache's keys and invalidation.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clearWordbookCache, detailCache, listCacheKeyOf, missedCache, missedKeyOf, pageCache, pageKeyOf, scopeOf } from "./wordbookCache.ts";

const page = { seen: 1, missedCount: 1, bestCount: 0, page: 1, pageCount: 1, entries: [] };

describe("cache keys", () => {
  it("tell apart account, pack, tab, order and page", () => {
    const a = scopeOf("u1", "ko");
    const q = { tab: "missed", order: "newest", page: 1 } as const;
    const keys = [
      pageKeyOf(a, q),
      pageKeyOf(scopeOf("u2", "ko"), q),
      pageKeyOf(scopeOf("u1", "es"), q),
      pageKeyOf(a, { ...q, tab: "best" }),
      pageKeyOf(a, { ...q, order: "most" }),
      pageKeyOf(a, { ...q, page: 2 }),
      listCacheKeyOf(a, "missed", "newest"),
      missedKeyOf(a, "gap"),
    ];
    assert.equal(new Set(keys).size, keys.length);
  });

  it("don't run an account and a pack together into another pair", () => {
    assert.notEqual(scopeOf("a", "bc"), scopeOf("ab", "c"));
  });
});

describe("clearWordbookCache", () => {
  it("empties pages, stats and missed lists", async () => {
    await pageCache.load("p", async () => page);
    await detailCache.load("d", async () => ({ run: 0, averageMs: null, wrongAnswers: [] }));
    await missedCache.load("m", async () => ["w1"]);
    clearWordbookCache();
    assert.equal(pageCache.peek("p"), undefined);
    assert.equal(detailCache.peek("d"), undefined);
    assert.equal(missedCache.peek("m"), undefined);
  });
});
