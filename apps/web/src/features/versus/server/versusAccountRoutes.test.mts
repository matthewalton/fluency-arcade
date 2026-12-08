/**
 * Unit tests for the mobile app's account-only Versus routes
 * (`POST /api/versus/find` and `GET /api/packs/[packId]/versus-record`),
 * with the session, FIND OPPONENT and the record read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { VersusRecord } from "@fluency-arcade/core/features/versus/versusRecord";

import { findPost, recordGet } from "./versusAccountRoutes.ts";

const signedIn = () => Promise.resolve("u1");
const guest = () => Promise.resolve(null);
const find = (body?: string) =>
  new Request("http://localhost/api/versus/find", { method: "POST", body });
const recordAt = new Request("http://localhost/api/packs/es-en/versus-record");
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });

const record: VersusRecord = {
  played: 1,
  won: 1,
  lost: 0,
  drawn: 0,
  winRate: 100,
  headToHead: [],
  recent: [],
  rating: 1016,
};

describe("findPost", () => {
  it("searches with the body's settings and answers the seat it took", async () => {
    const POST = findPost({
      currentUserId: signedIn,
      findOpponent: (input) => {
        assert.deepEqual(input, { packId: "es-en" });

        return Promise.resolve({ code: "BKTR", token: "t".repeat(32) });
      },
    });
    const res = await POST(find('{"packId":"es-en"}'));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { code: "BKTR", token: "t".repeat(32) });
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers null when the settings leave nothing to deal", async () => {
    const POST = findPost({
      currentUserId: signedIn,
      findOpponent: () => Promise.resolve(null),
    });

    assert.equal(await (await POST(find("{}"))).json(), null);
  });

  it("answers 401 for a guest, without searching", async () => {
    const POST = findPost({
      currentUserId: guest,
      findOpponent: () => assert.fail("findOpponent"),
    });

    assert.equal((await POST(find('{"packId":"es-en"}'))).status, 401);
  });

  it("answers 400 for a body that isn't JSON", async () => {
    const POST = findPost({
      currentUserId: signedIn,
      findOpponent: () => assert.fail("findOpponent"),
    });

    assert.equal((await POST(find("nope"))).status, 400);
  });
});

describe("recordGet", () => {
  it("answers the account's record with its rating in the path's pack", async () => {
    const GET = recordGet({
      currentUserId: signedIn,
      isPackId: (id) => id === "es-en",
      readVersusRecord: (userId, packId) => {
        assert.deepEqual([userId, packId], ["u1", "es-en"]);

        return Promise.resolve(record);
      },
    });
    const res = await GET(recordAt, ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), record);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading any record", async () => {
    const GET = recordGet({
      currentUserId: guest,
      isPackId: () => true,
      readVersusRecord: () => assert.fail("readVersusRecord"),
    });

    assert.equal((await GET(recordAt, ctx("es-en"))).status, 401);
  });

  it("answers 404 for an unknown pack", async () => {
    const GET = recordGet({
      currentUserId: signedIn,
      isPackId: () => false,
      readVersusRecord: () => assert.fail("readVersusRecord"),
    });

    assert.equal((await GET(recordAt, ctx("xx-en"))).status, 404);
  });
});
