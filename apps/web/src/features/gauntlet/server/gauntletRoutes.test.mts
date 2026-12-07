/**
 * Unit tests for the Gauntlet routes (`GET /api/packs/[packId]/gauntlet`
 * and `POST /api/gauntlet`), with the session, the read, the write and the
 * cache expiry stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { gauntletBestsGet, gauntletRunPost } from "./gauntletRoutes.ts";

const BESTS_URL = "http://localhost/api/packs/es-en/gauntlet";
const RUN_URL = "http://localhost/api/gauntlet";
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const post = (body: string) => new Request(RUN_URL, { method: "POST", body });
const run = {
  id: "0b6f4b8e-2f0c-4a5e-9a51-6f1d2c3b4a59",
  packId: "es-en",
  mode: "normal",
  rounds: 7,
};

describe("gauntletBestsGet", () => {
  it("answers the signed-in account's best run per mode in that pack", async () => {
    const GET = gauntletBestsGet({
      currentUserId: () => Promise.resolve("u1"),
      isPackId: (id) => id === "es-en",
      loadBestRuns: (userId, packId) =>
        Promise.resolve(
          userId === "u1" && packId === "es-en"
            ? { normal: 12, ultra: 3 }
            : { normal: 0, ultra: 0 },
        ),
    });

    const res = await GET(new Request(BESTS_URL), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { normal: 12, ultra: 3 });
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading any run", async () => {
    const GET = gauntletBestsGet({
      currentUserId: () => Promise.resolve(null),
      isPackId: () => true,
      loadBestRuns: () => assert.fail("a guest has no best run"),
    });

    assert.equal((await GET(new Request(BESTS_URL), ctx("es-en"))).status, 401);
  });

  it("answers 404 for an unknown pack", async () => {
    const GET = gauntletBestsGet({
      currentUserId: () => Promise.resolve("u1"),
      isPackId: () => false,
      loadBestRuns: () => assert.fail("not a pack"),
    });

    assert.equal((await GET(new Request(BESTS_URL), ctx("xx-yy"))).status, 404);
  });
});

describe("gauntletRunPost", () => {
  it("saves the run to the signed-in account and expires the cached runs", async () => {
    const calls: string[] = [];
    const POST = gauntletRunPost({
      currentUserId: () => Promise.resolve("u1"),
      writeGauntletRun: (userId, input) => {
        assert.equal(userId, "u1");
        assert.deepEqual(input, run);
        calls.push("write");

        return Promise.resolve(true);
      },
      expireRuns: () => calls.push("expire"),
    });

    const res = await POST(post(JSON.stringify(run)));

    assert.equal(res.status, 204);
    assert.deepEqual(calls, ["write", "expire"]);
  });

  it("answers 400 for a run the write refuses, and expires nothing", async () => {
    const POST = gauntletRunPost({
      currentUserId: () => Promise.resolve("u1"),
      writeGauntletRun: () => Promise.resolve(false),
      expireRuns: () => assert.fail("nothing was saved"),
    });

    assert.equal((await POST(post(JSON.stringify(run)))).status, 400);
  });

  it("answers 400 for a body that isn't JSON", async () => {
    const POST = gauntletRunPost({
      currentUserId: () => Promise.resolve("u1"),
      writeGauntletRun: () => assert.fail("nothing to write"),
      expireRuns: () => assert.fail("nothing was saved"),
    });

    assert.equal((await POST(post("not json"))).status, 400);
  });

  it("answers 401 for a guest, whose runs aren't kept", async () => {
    const POST = gauntletRunPost({
      currentUserId: () => Promise.resolve(null),
      writeGauntletRun: () => assert.fail("a guest's run isn't kept"),
      expireRuns: () => assert.fail("nothing was saved"),
    });

    assert.equal((await POST(post(JSON.stringify(run)))).status, 401);
  });
});
