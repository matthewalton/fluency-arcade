/**
 * Unit tests for the mobile app's Wordbook route
 * (`GET /api/packs/[packId]/wordbook`), with the session and the read
 * stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AppWordbook } from "@fluency-arcade/core/features/wordbook/wordbook";

import { wordbookGet } from "./wordbookGet.ts";

const WORDBOOK: AppWordbook = {
  book: {
    counts: { due: 1, learning: 0, new: 0, solid: 0 },
    tomorrow: 0,
    groups: {
      due: [
        {
          itemId: "w1",
          kinds: [
            { kind: "toTarget", right: 1, wrong: 2, timeouts: 0, run: 2 },
          ],
          right: 1,
          misses: 2,
          timeouts: 0,
          firstSeenAt: new Date("2026-12-01T10:00:00Z"),
          lastMissedAt: new Date("2026-12-06T10:00:00Z"),
          averageMs: 2400,
          label: { label: "due", recall: 0.5, missedAt: null },
          lastAt: new Date("2026-12-06T10:00:00Z"),
          nextDue: new Date("2026-12-06T10:10:00Z"),
        },
      ],
      learning: [],
      new: [],
      solid: [],
    },
    whole: true,
    at: new Date("2026-12-08T10:00:00Z"),
  },
  boards: {
    weeks: [{ solid: 0, right: 0.3 }],
    weak: null,
    focus: { kind: "toTarget", items: [{ itemId: "w1", label: "due" }] },
  },
};
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = (path: string) => new Request(`http://localhost${path}`);
const signedIn = () => Promise.resolve("u1");
const guest = () => Promise.resolve(null);

describe("wordbookGet", () => {
  it("answers the signed-in account's groups and boards in the pack", async () => {
    const asked: unknown[] = [];
    const GET = wordbookGet({
      currentUserId: signedIn,
      readAppWordbook: (userId, packId) => {
        asked.push([userId, packId]);

        return Promise.resolve(WORDBOOK);
      },
    });
    const res = await GET(get("/api/packs/es-en/wordbook"), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), JSON.parse(JSON.stringify(WORDBOOK)));
    assert.deepEqual(asked, [["u1", "es-en"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = wordbookGet({
      currentUserId: guest,
      readAppWordbook: () => assert.fail("a guest has no Wordbook"),
    });
    const res = await GET(get("/api/packs/es-en/wordbook"), ctx("es-en"));

    assert.equal(res.status, 401);
  });

  it("answers 404 when the read doesn't know the pack", async () => {
    const GET = wordbookGet({
      currentUserId: signedIn,
      readAppWordbook: () => Promise.resolve(null),
    });
    const res = await GET(get("/api/packs/xx-yy/wordbook"), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });
});
