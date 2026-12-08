/**
 * Unit tests for the word stats route
 * (`GET /api/packs/[packId]/words/[itemId]/stats`), with the session and the
 * round log read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";

import { wordStatsGet } from "./wordStatsGet.ts";

const DETAIL: WordbookDetail = {
  rightInARow: 3,
  averageMs: 2400,
  wrongAnswers: [{ given: "gata", kind: "toBase", count: 2 }],
  history: {
    all: { strip: [], speed: null },
    "word-strike": { strip: [], speed: null },
    gap: { strip: [], speed: null },
    match: { strip: [], speed: null },
    typing: { strip: [], speed: null },
  },
  where: { lines: [], weak: null },
};

const ctx = (packId: string, itemId: string) => ({
  params: Promise.resolve({ packId, itemId }),
});

const request = new Request("http://localhost/api/packs/x/words/y/stats");

describe("wordStatsGet", () => {
  it("answers 200 with the signed-in account's stats for the item, reading the session once", async () => {
    const asked: unknown[] = [];
    let sessionReads = 0;
    const GET = wordStatsGet({
      currentUserId: () => {
        sessionReads += 1;

        return Promise.resolve("u1");
      },
      loadWordbookItem: (userId, packId, itemId) => {
        asked.push([userId, packId, itemId]);

        return Promise.resolve(DETAIL);
      },
    });
    const res = await GET(request, ctx("es-en", "gato.cat"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), DETAIL);
    // The session is read once: the handler passes the account on.
    assert.deepEqual(asked, [["u1", "es-en", "gato.cat"]]);
    assert.equal(sessionReads, 1);
  });

  it("answers 401 for a guest, without reading the round log", async () => {
    let read = false;
    const GET = wordStatsGet({
      currentUserId: () => Promise.resolve(null),
      loadWordbookItem: () => {
        read = true;

        return Promise.resolve(DETAIL);
      },
    });
    const res = await GET(request, ctx("es-en", "gato.cat"));

    assert.equal(res.status, 401);
    assert.equal(read, false);
  });

  it("answers 404 for an unknown pack or an item not in the pack", async () => {
    const GET = wordStatsGet({
      currentUserId: () => Promise.resolve("u1"),
      loadWordbookItem: () => Promise.resolve(null),
    });
    const res = await GET(request, ctx("xx-yy", "nope"));

    assert.equal(res.status, 404);
  });

  it("is private and never stored, whatever the answer", async () => {
    const answers = [
      { userId: "u1", detail: DETAIL },
      { userId: null, detail: DETAIL },
      { userId: "u1", detail: null },
    ];

    for (const { userId, detail } of answers) {
      const GET = wordStatsGet({
        currentUserId: () => Promise.resolve(userId),
        loadWordbookItem: () => Promise.resolve(detail),
      });
      const res = await GET(request, ctx("es-en", "gato.cat"));

      assert.equal(res.headers.get("Cache-Control"), "private, no-store");
    }
  });
});
