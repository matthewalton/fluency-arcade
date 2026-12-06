/**
 * Unit tests for the leaderboard week: it starts on Monday 00:00 UTC, the
 * same day boundary as the daily challenge.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { msUntilNextWeek, weekStart } from "./week.ts";

describe("weekStart", () => {
  it("is the Monday 00:00 UTC before a time later in the week", () => {
    // Thursday 3 December 2026.
    assert.equal(
      weekStart(new Date("2026-12-03T15:30:00Z")).toISOString(),
      "2026-11-30T00:00:00.000Z",
    );
  });

  it("is the same Monday on the Sunday night before the reset", () => {
    assert.equal(
      weekStart(new Date("2026-12-06T23:59:59.999Z")).toISOString(),
      "2026-11-30T00:00:00.000Z",
    );
  });

  it("moves on at Monday 00:00 UTC exactly", () => {
    assert.equal(
      weekStart(new Date("2026-12-07T00:00:00Z")).toISOString(),
      "2026-12-07T00:00:00.000Z",
    );
  });
});

describe("msUntilNextWeek", () => {
  it("is the time left until next Monday 00:00 UTC", () => {
    // Thursday 15:30: 3 days and 8.5 hours to go.
    assert.equal(
      msUntilNextWeek(new Date("2026-12-03T15:30:00Z")),
      (3 * 24 + 8.5) * 60 * 60 * 1000,
    );
  });

  it("is a whole week at the reset itself", () => {
    assert.equal(
      msUntilNextWeek(new Date("2026-12-07T00:00:00Z")),
      7 * 24 * 60 * 60 * 1000,
    );
  });
});
