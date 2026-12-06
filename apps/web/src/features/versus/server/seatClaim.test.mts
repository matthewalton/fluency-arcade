/**
 * Unit tests for the conditional UPDATE that takes PLAYER 2's seat,
 * checked as the SQL it sends (ADR 0012, Matchmaking).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "../../../server/schema.ts";
import { seatClaim } from "./seatClaim.ts";

const now = new Date(Date.UTC(2026, 11, 4, 12));
const seat = { p2Name: null, p2UserId: null, p2Token: "hash" };
const whereOf = (sql: string) => sql.slice(sql.indexOf(" where "));

describe("seatClaim", () => {
  it("from a search, refuses a room taken off the search, so a waiter moving out leaves nobody behind", () => {
    const db = drizzle.mock({ schema });
    const { sql } = seatClaim(db, "room", seat, now, "search").toSQL();

    assert.equal(
      whereOf(sql),
      ' where ("versus_room"."id" = $7 and "versus_room"."p2_token" is null and "versus_room"."expires_at" > $8 and "versus_room"."open_since" is not null)',
    );
  });

  it("by room code, only needs the seat empty and the room live", () => {
    const db = drizzle.mock({ schema });
    const { sql } = seatClaim(db, "room", seat, now, "code").toSQL();

    assert.equal(
      whereOf(sql),
      ' where ("versus_room"."id" = $7 and "versus_room"."p2_token" is null and "versus_room"."expires_at" > $8)',
    );
  });
});
