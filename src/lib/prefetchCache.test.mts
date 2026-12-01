/**
 * Unit tests for the Wordbook's cache and prefetch lane.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createCache, createLane } from "./prefetchCache.ts";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("cache", () => {
  it("fetches once and then serves the value at once", async () => {
    const cache = createCache<number>(createLane(1));
    let calls = 0;
    const fetch = async () => ++calls;
    assert.equal(await cache.load("a", fetch), 1);
    assert.equal(cache.peek("a"), 1);
    assert.equal(await cache.load("a", fetch), 1);
    assert.equal(calls, 1);
  });

  it("shares one load between callers", async () => {
    const cache = createCache<number>(createLane(1));
    let calls = 0;
    const fetch = async () => (await wait(5), ++calls);
    const both = await Promise.all([cache.load("a", fetch), cache.load("a", fetch)]);
    assert.deepEqual(both, [1, 1]);
  });

  it("keeps neither a null result nor a failure", async () => {
    const cache = createCache<number>(createLane(1));
    assert.equal(await cache.load("a", async () => null), null);
    await assert.rejects(cache.load("b", async () => Promise.reject(new Error("offline"))));
    assert.equal(cache.peek("a"), undefined);
    assert.equal(cache.peek("b"), undefined);
    assert.equal(await cache.load("b", async () => 2), 2);
  });

  it("clear drops values and a load still in flight", async () => {
    const cache = createCache<number>(createLane(1));
    await cache.load("a", async () => 1);
    const slow = cache.load("b", async () => (await wait(10), 2));
    cache.clear();
    assert.equal(cache.peek("a"), undefined);
    assert.equal(await slow, 2);
    assert.equal(cache.peek("b"), undefined);
    assert.equal(await cache.load("a", async () => 3), 3);
  });
});

describe("prefetch", () => {
  it("fills the cache in the background, and not twice", async () => {
    const cache = createCache<number>(createLane(1));
    let calls = 0;
    const fetch = async () => ++calls;
    cache.prefetch("a", fetch);
    cache.prefetch("a", fetch);
    await wait(30);
    assert.equal(cache.peek("a"), 1);
    assert.equal(calls, 1);
  });

  it("skips what is already cached", async () => {
    const cache = createCache<number>(createLane(1));
    await cache.load("a", async () => 1);
    let calls = 0;
    cache.prefetch("a", async () => ++calls);
    await wait(20);
    assert.equal(calls, 0);
  });

  it("waits for a click's load, and runs one prefetch at a time", async () => {
    const cache = createCache<string>(createLane(1));
    const log: string[] = [];
    const click = cache.load("click", async () => (await wait(30), log.push("click"), "c"));
    cache.prefetch("p1", async () => (log.push("p1 start"), await wait(10), log.push("p1 end"), "1"));
    cache.prefetch("p2", async () => (log.push("p2 start"), "2"));
    await click;
    await wait(60);
    assert.deepEqual(log, ["click", "p1 start", "p1 end", "p2 start"]);
  });

  it("a click on a key being prefetched joins that load", async () => {
    const cache = createCache<number>(createLane(1));
    let calls = 0;
    const fetch = async () => (await wait(20), ++calls);
    cache.prefetch("a", fetch);
    await wait(10);
    assert.equal(await cache.load("a", fetch), 1);
    assert.equal(calls, 1);
  });

  it("a failed prefetch doesn't stop the next one", async () => {
    const cache = createCache<number>(createLane(1));
    cache.prefetch("a", async () => Promise.reject(new Error("offline")));
    cache.prefetch("b", async () => 2);
    await wait(30);
    assert.equal(cache.peek("a"), undefined);
    assert.equal(cache.peek("b"), 2);
  });
});

describe("cache limits and cancelling", () => {
  it("queues a key once, and cancelPrefetches drops what is waiting", async () => {
    const cache = createCache<number>(createLane(20));
    let calls = 0;
    const fetch = async () => ++calls;
    cache.prefetch("a", fetch);
    cache.prefetch("a", fetch);
    cache.prefetch("b", fetch);
    cache.cancelPrefetches();
    await wait(60);
    assert.equal(calls, 0);
    cache.prefetch("a", fetch);
    await wait(60);
    assert.equal(calls, 1);
  });

  it("clear drops queued prefetches", async () => {
    const cache = createCache<number>(createLane(20));
    cache.prefetch("a", async () => 1);
    cache.clear();
    await wait(60);
    assert.equal(cache.peek("a"), undefined);
  });

  it("drops the least recently used entry past the limit", async () => {
    const cache = createCache<number>(createLane(1));
    for (let i = 0; i < 200; i++) await cache.load(`k${i}`, async () => i);
    cache.peek("k0");
    await cache.load("new", async () => -1);
    assert.equal(cache.peek("k0"), 0);
    assert.equal(cache.peek("k1"), undefined);
  });
});
