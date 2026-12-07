/**
 * Unit tests for the leaderboards route
 * (`GET /api/packs/[packId]/leaderboards`), with the session and the read
 * stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Board } from "@fluency-arcade/core/features/leaderboard/leaderboard";

import { leaderboardsGet } from "./leaderboardsGet.ts";

const URL = "http://localhost/api/packs/es-en/leaderboards";
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const board: Board = { top: [], you: { kind: "signIn" } };
const boards = {
  normal: { week: board, all: board },
  ultra: { week: board, all: board },
};

describe("leaderboardsGet", () => {
  it("answers the pack's boards as the signed-in account sees them", async () => {
    const GET = leaderboardsGet({
      currentAccount: () => Promise.resolve({ id: "u1", username: "pip" }),
      isPackId: (id) => id === "es-en",
      readLeaderboards: (account, packId) => {
        assert.deepEqual(account, { id: "u1", username: "pip" });
        assert.equal(packId, "es-en");

        return Promise.resolve({ boards, now: 5 });
      },
    });

    const res = await GET(new Request(URL), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { boards, now: 5 });
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers a guest too, who gets the sign-in row", async () => {
    const GET = leaderboardsGet({
      currentAccount: () => Promise.resolve(null),
      isPackId: () => true,
      readLeaderboards: (account) => {
        assert.equal(account, null);

        return Promise.resolve({ boards, now: 5 });
      },
    });

    assert.equal((await GET(new Request(URL), ctx("es-en"))).status, 200);
  });

  it("answers 404 for an unknown pack", async () => {
    const GET = leaderboardsGet({
      currentAccount: () => Promise.resolve(null),
      isPackId: () => false,
      readLeaderboards: () => assert.fail("not a pack"),
    });

    assert.equal((await GET(new Request(URL), ctx("xx-yy"))).status, 404);
  });
});
