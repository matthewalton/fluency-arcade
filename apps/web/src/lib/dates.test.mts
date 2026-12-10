import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "next-intl";

import {
  timeLeftLabel,
  timeLeftText,
  weekLeftLabel,
  weekLeftText,
} from "./dates.ts";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

const MIN = 60_000;
const HOUR = 60 * MIN;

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

describe("timeLeftLabel", () => {
  it("spells out whole hours, rounded down, for screen readers", () => {
    assert.equal(timeLeftLabel(8 * HOUR + 37 * MIN, t), "8 hours");
    assert.equal(timeLeftLabel(HOUR, t), "1 hour");
  });

  it("spells out minutes, rounded down, under an hour", () => {
    assert.equal(timeLeftLabel(12 * MIN, t), "12 minutes");
    assert.equal(timeLeftLabel(MIN + 59_000, t), "1 minute");
  });

  it("never goes below zero", () => {
    assert.equal(timeLeftLabel(30_000, t), "0 minutes");
    assert.equal(timeLeftLabel(-MIN, t), "0 minutes");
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

describe("weekLeftLabel", () => {
  it("spells out days and hours for screen readers", () => {
    assert.equal(
      weekLeftLabel(4 * 24 * HOUR + 6 * HOUR + 59 * MIN, t),
      "4 days 6 hours",
    );
    assert.equal(weekLeftLabel(25 * HOUR, t), "1 day 1 hour");
  });

  it("spells out hours, then minutes, in the last day", () => {
    assert.equal(weekLeftLabel(23 * HOUR + 59 * MIN, t), "23 hours");
    assert.equal(weekLeftLabel(HOUR, t), "1 hour");
    assert.equal(weekLeftLabel(12 * MIN, t), "12 minutes");
    assert.equal(weekLeftLabel(MIN, t), "1 minute");
  });
});
