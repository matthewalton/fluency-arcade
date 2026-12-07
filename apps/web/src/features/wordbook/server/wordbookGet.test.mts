/**
 * Unit tests for the mobile app's Wordbook routes
 * (`GET /api/packs/[packId]/wordbook` and `.../wordbook/list`), with the
 * session and the reads stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { WordbookEntry } from "@fluency-arcade/core/features/wordbook/wordbook";

import { wordbookGet, wordbookListGet } from "./wordbookGet.ts";

const ENTRY: WordbookEntry = {
  itemId: "w1",
  kinds: [{ kind: "toTarget", right: 1, wrong: 2, timeouts: 0, run: 2 }],
  right: 1,
  misses: 2,
  timeouts: 0,
  firstSeenAt: new Date("2026-12-01T10:00:00Z"),
  lastMissedAt: new Date("2026-12-06T10:00:00Z"),
  averageMs: 2400,
};
const BOOK = {
  seen: 3,
  missedCount: 1,
  bestCount: 0,
  page: 1,
  pageCount: 1,
  entries: [ENTRY],
  list: null,
};
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = (path: string) => new Request(`http://localhost${path}`);
const signedIn = () => Promise.resolve("u1");
const guest = () => Promise.resolve(null);

describe("wordbookGet", () => {
  it("answers a page of the tab, read for the signed-in account as the query asks", async () => {
    const asked: unknown[] = [];
    const GET = wordbookGet({
      currentUserId: signedIn,
      readWordbook: (userId, packId, query) => {
        asked.push([userId, packId, query]);

        return Promise.resolve(BOOK);
      },
    });
    const res = await GET(
      get("/api/packs/es-en/wordbook?tab=missed&order=most&page=2"),
      ctx("es-en"),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), JSON.parse(JSON.stringify(BOOK)));
    assert.deepEqual(asked, [
      ["u1", "es-en", { tab: "missed", order: "most", page: 2 }],
    ]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = wordbookGet({
      currentUserId: guest,
      readWordbook: () => assert.fail("a guest has no Wordbook"),
    });
    const res = await GET(
      get("/api/packs/es-en/wordbook?tab=missed&order=newest&page=1"),
      ctx("es-en"),
    );

    assert.equal(res.status, 401);
  });

  it("answers 404 when the read can't take the pack or the query", async () => {
    const GET = wordbookGet({
      currentUserId: signedIn,
      readWordbook: () => Promise.resolve(null),
    });
    const res = await GET(get("/api/packs/xx-yy/wordbook"), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });
});

describe("wordbookListGet", () => {
  it("answers the tab's whole list, read for the signed-in account in the order asked", async () => {
    const asked: unknown[] = [];
    const GET = wordbookListGet({
      currentUserId: signedIn,
      readWordbookList: (userId, packId, tab, order) => {
        asked.push([userId, packId, tab, order]);

        return Promise.resolve([ENTRY]);
      },
    });
    const res = await GET(
      get("/api/packs/es-en/wordbook/list?tab=best&order=newest"),
      ctx("es-en"),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), JSON.parse(JSON.stringify([ENTRY])));
    assert.deepEqual(asked, [["u1", "es-en", "best", "newest"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = wordbookListGet({
      currentUserId: guest,
      readWordbookList: () => assert.fail("a guest has no Wordbook"),
    });
    const res = await GET(
      get("/api/packs/es-en/wordbook/list?tab=missed&order=newest"),
      ctx("es-en"),
    );

    assert.equal(res.status, 401);
  });

  it("answers 404 when the read can't take the pack or the query", async () => {
    const GET = wordbookListGet({
      currentUserId: signedIn,
      readWordbookList: () => Promise.resolve(null),
    });
    const res = await GET(
      get("/api/packs/es-en/wordbook/list?tab=all"),
      ctx("es-en"),
    );

    assert.equal(res.status, 404);
  });
});
