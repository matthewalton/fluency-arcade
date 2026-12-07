/**
 * The page's first read of an Arena match (#563) only looks: a match whose
 * challenge is past its fuse comes back as stored, and nothing is written.
 * The database is Neon's HTTP API with `fetch` mocked, so every statement
 * sent is seen; tests never reach a real database.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { afterEach, describe, it, mock } from "node:test";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "../../../server/schema.ts";

// `arenaRows.ts` is server-only code; resolve the marker as a server component
// would (as `src/server/ably.test.mts` does).
register(
  `data:text/javascript,${encodeURIComponent(`
    export const resolve = (specifier, context, next) =>
      next(specifier, specifier === "server-only"
        ? { ...context, conditions: [...context.conditions, "react-server"] }
        : context);
  `)}`,
);

const { seatMatch } = await import("./arenaRows.ts");

const MATCH_ID = "0b6f9b1e-7c1a-4c39-9d0e-2f1f0d3e4a51";
const now = Date.UTC(2026, 11, 7, 12);
const at = (ms: number) => new Date(now + ms).toISOString().replace("Z", "");

/** The stored rows, by column, for each table the read selects from. */
const TABLES: Record<string, Record<string, unknown>[]> = {
  arena_match: [
    {
      id: MATCH_ID,
      p1_user_id: "ana",
      p1_pack_id: "es-en",
      p1_rating_before: "1000",
      p2_user_id: "bo",
      p2_pack_id: "ko-en",
      p2_rating_before: "1000",
      created_at: at(-60_000),
      p1_rematch: "f",
      p2_rematch: "f",
    },
  ],
  // PLAYER 1's challenge: its fuse ran out a minute ago, still open.
  arena_round: [
    {
      match_id: MATCH_ID,
      seat: "p1",
      n: "1",
      minigame: "word-strike",
      prompt_id: "w1",
      prompt_kind: "word",
      fuse_ms: "8000",
      starts_at: at(-68_000),
      deadline: at(-60_000),
    },
  ],
};
const BOOLEAN = 16;
const TEXT = 25;

/** The statements the read sent, in order. */
let sent: string[] = [];

/** Answers each statement as Neon's HTTP API would, from `TABLES`. */
function fakeNeon() {
  mock.method(globalThis, "fetch", (_url: string, init: { body: string }) => {
    const { query } = JSON.parse(init.body) as { query: string };

    sent.push(query);
    const columns = [
      ...(query.match(/^select (.*?) from/)?.[1] ?? "").matchAll(/"(\w+)"/g),
    ].map((m) => m[1]);
    const table = query.match(/ from "(\w+)"/)?.[1] ?? "";
    const rows = TABLES[table] ?? [];

    return Promise.resolve(
      Response.json({
        command: "SELECT",
        rowCount: rows.length,
        fields: columns.map((name) => ({
          name,
          dataTypeID: name.endsWith("_rematch") ? BOOLEAN : TEXT,
        })),
        rows: rows.map((row) => columns.map((c) => row[c] ?? null)),
      }),
    );
  });
}

const db = drizzle(neon("postgresql://u:p@ep-test.neon.tech/db"), { schema });

afterEach(() => {
  mock.restoreAll();
  sent = [];
});

describe("seatMatch", () => {
  it("reads a match past its fuse as stored, writing nothing", async () => {
    fakeNeon();
    const read = await seatMatch(db, MATCH_ID, "ana");

    assert.equal(read?.seat, "p1");
    assert.equal(read.match.endedAt, null);
    assert.deepEqual(
      read.rounds.map((r) => [r.seat, r.n, r.outcome]),
      [["p1", 1, null]],
    );
    assert.ok(sent.length > 0);
    assert.ok(
      sent.every((q) => q.startsWith("select ")),
      `only reads, but sent:\n${sent.join("\n")}`,
    );
  });

  it("gives the rival's seat to the rival", async () => {
    fakeNeon();

    assert.equal((await seatMatch(db, MATCH_ID, "bo"))?.seat, "p2");
  });

  it("is null for an account not in the match, without reading its challenges", async () => {
    fakeNeon();

    assert.equal(await seatMatch(db, MATCH_ID, "cy"), null);
    assert.ok(sent.every((q) => !q.includes('"arena_round"')));
  });

  it("is null for an id that isn't a match's, asking the database nothing", async () => {
    fakeNeon();

    assert.equal(await seatMatch(db, "not-a-match", "ana"), null);
    assert.deepEqual(sent, []);
  });
});
