/**
 * Unit tests for what screen readers hear on the done DAILY card: the time
 * to the next daily spelled out.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "use-intl";

import { timeLeftLabel } from "./dailyLabels.ts";

const t = createTranslator({ locale: "en", messages: en });

const MIN = 60_000;
const HOUR = 60 * MIN;

describe("timeLeftLabel", () => {
  it("spells out whole hours, rounded down as the card shows them", () => {
    assert.equal(timeLeftLabel(8 * HOUR + 59 * MIN, t), "8 hours");
    assert.equal(timeLeftLabel(HOUR, t), "1 hour");
  });

  it("spells out minutes in the last hour", () => {
    assert.equal(timeLeftLabel(12 * MIN, t), "12 minutes");
    assert.equal(timeLeftLabel(MIN, t), "1 minute");
    assert.equal(timeLeftLabel(-5, t), "0 minutes");
  });

  it("reads the done card's line as a sentence", () => {
    assert.equal(
      t("daily.nextAria", {
        streak: t("daily.streakOne"),
        time: timeLeftLabel(5 * HOUR, t),
      }),
      "Streak: 1 day. Next daily in 5 hours.",
    );
  });
});
