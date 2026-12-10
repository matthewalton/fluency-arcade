/**
 * Unit tests for what screen readers hear on the leaderboard: a ranked row
 * as one sentence, and THIS WEEK's countdown spelled out.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "use-intl";

import { rowLabel, weekLeftLabel } from "./labels.ts";

const t = createTranslator({ locale: "en", messages: en });

const MIN = 60_000;
const HOUR = 60 * MIN;

describe("rowLabel", () => {
  it("reads a ranked row as one sentence", () => {
    assert.equal(
      rowLabel({ rank: 1, username: "matt", rounds: 23 }, t),
      "Rank 1: matt, 23 rounds",
    );
  });

  it("says 1 round, not 1 rounds", () => {
    assert.equal(
      rowLabel({ rank: 7, username: "ana", rounds: 1 }, t),
      "Rank 7: ana, 1 round",
    );
  });
});

describe("weekLeftLabel", () => {
  it("spells out days and hours", () => {
    assert.equal(
      weekLeftLabel(4 * 24 * HOUR + 6 * HOUR + 59 * MIN, t),
      "Resets in 4 days 6 hours",
    );
    assert.equal(weekLeftLabel(25 * HOUR, t), "Resets in 1 day 1 hour");
  });

  it("spells out hours in the last day and minutes in the last hour", () => {
    assert.equal(weekLeftLabel(HOUR, t), "Resets in 1 hour");
    assert.equal(weekLeftLabel(12 * MIN, t), "Resets in 12 minutes");
    assert.equal(weekLeftLabel(MIN, t), "Resets in 1 minute");
  });
});
