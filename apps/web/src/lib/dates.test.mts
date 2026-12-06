import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "next-intl";

import { dateText, dayText, timeLeftText, weekLeftText } from "./dates.ts";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

const MIN = 60_000;
const HOUR = 60 * MIN;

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

describe("timeLeftText", () => {
  it("gives whole hours, rounded down, from an hour up", () => {
    assert.equal(timeLeftText(8 * HOUR + 37 * MIN, t), "8h");
    assert.equal(timeLeftText(HOUR, t), "1h");
    assert.equal(timeLeftText(23 * HOUR + 59 * MIN, t), "23h");
  });

  it("gives minutes, rounded down, under an hour", () => {
    assert.equal(timeLeftText(59 * MIN + 59_000, t), "59m");
    assert.equal(timeLeftText(12 * MIN, t), "12m");
  });

  it("never goes below zero", () => {
    assert.equal(timeLeftText(30_000, t), "0m");
    assert.equal(timeLeftText(-MIN, t), "0m");
  });
});

describe("weekLeftText", () => {
  it("gives days and hours, rounded down, from a day up", () => {
    assert.equal(weekLeftText(4 * 24 * HOUR + 6 * HOUR + 59 * MIN, t), "4D 6H");
    assert.equal(weekLeftText(24 * HOUR, t), "1D 0H");
  });

  it("gives hours, then minutes, in the last day", () => {
    assert.equal(weekLeftText(23 * HOUR + 59 * MIN, t), "23H");
    assert.equal(weekLeftText(12 * MIN, t), "12M");
    assert.equal(weekLeftText(-MIN, t), "0M");
  });
});
