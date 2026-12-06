/**
 * Unit tests for clearing a deleted account's name from its versus seats,
 * checked as the SQL the updates send.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "../../../server/schema.ts";
import { seatNameClears } from "./seatNames.ts";

describe("seatNameClears", () => {
  it("clears the name on each room and match seat the account held, and nothing else", () => {
    const db = drizzle.mock({ schema });

    assert.deepEqual(
      seatNameClears(db, "gone").map((q) => q.toSQL()),
      [
        {
          sql: 'update "versus_room" set "p1_name" = $1 where "versus_room"."p1_user_id" = $2',
          params: [null, "gone"],
        },
        {
          sql: 'update "versus_room" set "p2_name" = $1 where "versus_room"."p2_user_id" = $2',
          params: [null, "gone"],
        },
        {
          sql: 'update "versus_match" set "p1_name" = $1 where "versus_match"."p1_user_id" = $2',
          params: [null, "gone"],
        },
        {
          sql: 'update "versus_match" set "p2_name" = $1 where "versus_match"."p2_user_id" = $2',
          params: [null, "gone"],
        },
      ],
    );
  });
});
