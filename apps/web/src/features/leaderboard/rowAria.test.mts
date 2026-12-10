/**
 * Unit tests for what screen readers hear on the Gauntlet leaderboard: a row
 * reads as one sentence, with 1 round in the singular, and the reset
 * countdown reads as words.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "next-intl";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

describe("leaderboard aria labels", () => {
  it("reads a row as its rank, name and rounds", () => {
    assert.equal(
      t("leaderboard.rowAria", { rank: 1, name: "matt", rounds: 23 }),
      "Rank 1: matt, 23 rounds",
    );
    assert.equal(
      t("leaderboard.rowAria", { rank: 10, name: "sam", rounds: 1 }),
      "Rank 10: sam, 1 round",
    );
  });

  it("reads the reset countdown as words", () => {
    assert.equal(
      t("leaderboard.resetsInAria", { time: "4 days 6 hours" }),
      "Resets in 4 days 6 hours",
    );
  });
});
