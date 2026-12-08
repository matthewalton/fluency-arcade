/**
 * Unit tests for days and dates as the interface shows them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en } from "../i18n/en.ts";
import { dateText, dayDateText, dayText } from "./dayText.ts";

/** Noon `days` local calendar days before today, clear of midnight. */
const daysBack = (days: number) => {
  const d = new Date();

  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - days, 12);
};

const DAYS: Partial<Record<string, string>> = {
  "days.today": en.days.today,
  "days.yesterday": en.days.yesterday,
  "days.ago": en.days.ago,
};

/** Reads the day words from the interface text, as an app's translator does. */
const t = (key: string, values?: Record<string, string | number>) =>
  (DAYS[key] ?? key).replace("{n}", String(values?.n));

describe("dayText", () => {
  it("says TODAY and YESTERDAY for the last two days", () => {
    assert.equal(dayText(daysBack(0), t), "TODAY");
    assert.equal(dayText(daysBack(1), t), "YESTERDAY");
  });

  it("counts the days before that", () => {
    assert.equal(dayText(daysBack(2), t), "2 DAYS AGO");
    assert.equal(dayText(daysBack(30), t), "30 DAYS AGO");
  });
});

describe("dateText", () => {
  it("says TODAY for today, else the day and short month", () => {
    assert.equal(dateText(daysBack(0), "en", t), "TODAY");
    assert.equal(dateText(new Date(2024, 10, 26, 12), "en", t), "NOV 26");
  });

  it("formats dates in the interface language it is given", () => {
    assert.equal(dateText(new Date(2024, 10, 26, 12), "fr", t), "26 NOV.");
  });
});

describe("dayDateText", () => {
  it("says TODAY for today, else the day before the short month", () => {
    assert.equal(dayDateText(daysBack(0), "en", t), "TODAY");
    assert.equal(dayDateText(new Date(2024, 10, 21, 12), "en", t), "21 NOV");
  });

  it("keeps the interface language's month word", () => {
    assert.equal(dayDateText(new Date(2024, 10, 21, 12), "fr", t), "21 NOV.");
  });
});
