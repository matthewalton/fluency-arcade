/**
 * Unit tests for the leaderboard queries: the SQL that picks each account's
 * best run and counts the accounts ahead of the viewer. Built with Drizzle's
 * mock database, so no database is needed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "../../../server/schema.ts";
import { placeQuery, topRunsQuery } from "./leaderboardQueries.ts";

const db = drizzle.mock({ schema });
const WEEK = "2026-11-30T00:00:00.000Z";

describe("topRunsQuery", () => {
  const { sql, params } = topRunsQuery(db, "ko-en", "normal", WEEK).toSQL();

  it("keeps one run per account: its highest, the earliest of equal runs", () => {
    assert.match(sql, /select distinct on \("gauntlet_run"\."user_id"\)/);
    assert.match(
      sql,
      /order by "gauntlet_run"\."user_id", "gauntlet_run"\."rounds" desc, "gauntlet_run"\."finished_at" asc/,
    );
  });

  it("reads one pack and mode, and only runs since the week's start", () => {
    assert.match(sql, /"gauntlet_run"\."pack_id" = \$1/);
    assert.match(sql, /"gauntlet_run"\."mode" = \$2/);
    assert.match(sql, /"gauntlet_run"\."finished_at" >= \$3/);
    assert.deepEqual(params.slice(0, 2), ["ko-en", "normal"]);
    assert.equal(new Date(String(params[2])).toISOString(), WEEK);
  });

  it("leaves out accounts with no username", () => {
    assert.match(sql, /"user"\."username" is not null/);
  });

  it("lists the top 10 best runs, ties to whoever reached them first", () => {
    assert.match(
      sql,
      /order by "best"\."rounds" desc, "best"\."finished_at" asc limit \$\d/,
    );
    assert.equal(params.at(-1), 10);
  });

  it("reads every run for ALL TIME", () => {
    const all = topRunsQuery(db, "ko-en", "ultra", null).toSQL();

    assert.doesNotMatch(all.sql, /finished_at" >=/);
    assert.deepEqual(all.params.slice(0, 2), ["ko-en", "ultra"]);
  });
});

describe("placeQuery", () => {
  const { sql, params } = placeQuery(db, "u1", "ko-en", "normal", null).toSQL();

  it("reads the viewer's own best run", () => {
    assert.match(sql, /"best"\."user_id" = \$\d/);
    assert.ok(params.includes("u1"));
  });

  it("counts as ahead only accounts with a better best run (a tie isn't ahead), from the same named best runs as the top 10", () => {
    assert.match(
      sql,
      /left join "ahead" on "ahead"\."rounds" > "mine"\."rounds"/,
    );
    assert.match(sql, /count\("ahead"\."rounds"\)/);
    assert.match(sql, /"user"\."username" is not null/);
  });
});
