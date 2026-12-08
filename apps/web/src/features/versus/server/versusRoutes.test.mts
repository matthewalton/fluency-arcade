/**
 * Unit tests for the mobile app's Versus routes (`POST /api/versus` and
 * `POST /api/versus/[code]/…`), with the moves stubbed: each takes the code
 * from the path, the seat token from its header and the rest from the JSON
 * body, and answers what the move answered.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SEAT_TOKEN_HEADER } from "@fluency-arcade/core/features/versus/versus";

import { type RouteMoves, versusPosts } from "./versusRoutes.ts";

const ctx = (code: string) => ({ params: Promise.resolve({ code }) });
const post = (body?: string, token?: string) =>
  new Request("http://localhost/api/versus/BKTR/x", {
    method: "POST",
    body,
    headers: token ? { [SEAT_TOKEN_HEADER]: token } : {},
  });
const refused = { ok: false as const, error: "missing" as const };

/** Every move fails the test unless the test gives its own. */
const moves = (over: Partial<RouteMoves>): RouteMoves => ({
  createRoom: () => assert.fail("createRoom"),
  joinRoom: () => assert.fail("joinRoom"),
  answerRound: () => assert.fail("answerRound"),
  sendRaceWords: () => assert.fail("sendRaceWords"),
  requestRematch: () => assert.fail("requestRematch"),
  leaveRoom: () => assert.fail("leaveRoom"),
  sawMatchEnd: () => assert.fail("sawMatchEnd"),
  listenToken: () => assert.fail("listenToken"),
  ...over,
});

describe("versusPosts", () => {
  it("makes a room from the body's settings and answers the seat", async () => {
    const { create } = versusPosts(
      moves({
        createRoom: (input) => {
          assert.deepEqual(input, { packId: "es-en" });

          return Promise.resolve({ code: "BKTR", token: "t".repeat(32) });
        },
      }),
    );
    const res = await create(post('{"packId":"es-en"}'));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { code: "BKTR", token: "t".repeat(32) });
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("joins the path's room", async () => {
    const { join } = versusPosts(
      moves({
        joinRoom: (code) =>
          Promise.resolve(
            code === "BKTR" ? { ok: true, token: "seat" } : refused,
          ),
      }),
    );

    assert.deepEqual(await (await join(post(), ctx("BKTR"))).json(), {
      ok: true,
      token: "seat",
    });
  });

  it("answers a round with the path's code, the header's token and the body's answer", async () => {
    const { answer } = versusPosts(
      moves({
        answerRound: (code, token, n, given) => {
          assert.deepEqual([code, token, n, given], ["BKTR", "seat", 3, "dog"]);

          return Promise.resolve(refused);
        },
      }),
    );
    const res = await answer(
      post('{"n":3,"given":"dog"}', "seat"),
      ctx("BKTR"),
    );

    assert.deepEqual(await res.json(), refused);
  });

  it("sends a race's words from the body", async () => {
    const { raceWords } = versusPosts(
      moves({
        sendRaceWords: (code, token, from, words) => {
          assert.deepEqual(
            [code, token, from, words],
            ["BKTR", "seat", 2, ["el"]],
          );

          return Promise.resolve(refused);
        },
      }),
    );

    await raceWords(post('{"from":2,"words":["el"]}', "seat"), ctx("BKTR"));
  });

  it("passes no token when the header is missing, so the move refuses", async () => {
    const { rematch } = versusPosts(
      moves({
        requestRematch: (code, token) => {
          assert.equal(token, null);

          return Promise.resolve(refused);
        },
      }),
    );

    assert.deepEqual(
      await (await rematch(post(), ctx("BKTR"))).json(),
      refused,
    );
  });

  it("answers 204 once leaving, or seeing the match end, has run", async () => {
    const ran: string[] = [];
    const routes = versusPosts(
      moves({
        leaveRoom: (code, token) => {
          ran.push(`leave ${String(code)} ${String(token)}`);

          return Promise.resolve();
        },
        sawMatchEnd: (code, token) => {
          ran.push(`saw ${String(code)} ${String(token)}`);

          return Promise.resolve();
        },
      }),
    );

    assert.equal(
      (await routes.leave(post(undefined, "seat"), ctx("BKTR"))).status,
      204,
    );
    assert.equal(
      (await routes.sawEnd(post(undefined, "seat"), ctx("BKTR"))).status,
      204,
    );
    assert.deepEqual(ran, ["leave BKTR seat", "saw BKTR seat"]);
  });

  it("answers the seat's listen grant", async () => {
    const { listen } = versusPosts(
      moves({
        listenToken: () => Promise.resolve({ via: "local", token: "abc" }),
      }),
    );

    assert.deepEqual(
      await (await listen(post(undefined, "seat"), ctx("BKTR"))).json(),
      {
        via: "local",
        token: "abc",
      },
    );
  });

  it("answers 400 for a body that isn't JSON, without moving", async () => {
    const { answer, create } = versusPosts(moves({}));

    assert.equal((await answer(post("{", "seat"), ctx("BKTR"))).status, 400);
    assert.equal((await create(post("nope"))).status, 400);
  });
});
