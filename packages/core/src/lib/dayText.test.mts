/**
 * Unit tests for days and dates as the interface shows them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dateText, dayText } from "./dayText.ts";

/** Noon `days` local calendar days before today, clear of midnight. */
const daysBack = (days: number) => {
  const d = new Date();

  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - days, 12);
};

describe("dayText", () => {
  it("says TODAY and YESTERDAY for the last two days", () => {
    assert.equal(dayText(daysBack(0), "en"), "TODAY");
    assert.equal(dayText(daysBack(1), "en"), "YESTERDAY");
  });

  it("counts the days before that", () => {
    assert.equal(dayText(daysBack(2), "en"), "2 DAYS AGO");
    assert.equal(dayText(daysBack(30), "en"), "30 DAYS AGO");
  });
});

describe("dateText", () => {
  it("says TODAY for today, else the day and short month", () => {
    assert.equal(dateText(daysBack(0), "en"), "TODAY");
    assert.equal(dateText(new Date(2024, 10, 26, 12), "en"), "NOV 26");
  });
});

describe("dates in the interface language", () => {
  it("formats days and dates in the language it is given", () => {
    assert.equal(dayText(daysBack(1), "fr"), "HIER");
    assert.equal(dateText(new Date(2024, 10, 26, 12), "fr"), "26 NOV.");
  });
});
