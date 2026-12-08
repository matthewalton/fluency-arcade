/**
 * Unit tests for reading the versus record route's JSON in the mobile app.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { versusRecordFromJson } from "./versusRecord.ts";

const match = {
  rival: "MINA",
  minigame: "word-strike",
  won: true,
  drawn: false,
  reason: "hearts",
  hearts: 2,
  rivalHearts: 0,
  endedAt: "2026-12-07T10:00:00.000Z",
};
const record = {
  played: 3,
  won: 2,
  lost: 1,
  drawn: 0,
  winRate: null,
  headToHead: [{ name: "MINA", won: 2, lost: 1 }],
  recent: [match, { ...match, rival: null, won: false }],
  rating: 1016,
};

describe("versusRecordFromJson", () => {
  it("reads the record back, with each match's end a date again", () => {
    const read = versusRecordFromJson(JSON.parse(JSON.stringify(record)));

    assert.deepEqual(read, {
      ...record,
      recent: [
        { ...match, endedAt: new Date("2026-12-07T10:00:00.000Z") },
        {
          ...match,
          rival: null,
          won: false,
          endedAt: new Date("2026-12-07T10:00:00.000Z"),
        },
      ],
    });
  });

  it("keeps a whole-percent win rate", () => {
    assert.equal(versusRecordFromJson({ ...record, winRate: 67 })?.winRate, 67);
  });

  it("refuses anything that isn't a record", () => {
    assert.equal(versusRecordFromJson(null), null);
    assert.equal(versusRecordFromJson({ ...record, rating: "1016" }), null);
    assert.equal(
      versusRecordFromJson({ ...record, headToHead: [{ name: 3 }] }),
      null,
    );
    assert.equal(
      versusRecordFromJson({
        ...record,
        recent: [{ ...match, minigame: "chess" }],
      }),
      null,
    );
    assert.equal(
      versusRecordFromJson({
        ...record,
        recent: [{ ...match, endedAt: "not a day" }],
      }),
      null,
    );
  });
});
