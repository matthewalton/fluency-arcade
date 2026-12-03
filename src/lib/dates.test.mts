import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { timeLeftText } from "./dates.ts";

const MIN = 60_000;
const HOUR = 60 * MIN;

describe("timeLeftText", () => {
  it("gives whole hours, rounded down, from an hour up", () => {
    assert.equal(timeLeftText(8 * HOUR + 37 * MIN), "8h");
    assert.equal(timeLeftText(HOUR), "1h");
    assert.equal(timeLeftText(23 * HOUR + 59 * MIN), "23h");
  });

  it("gives minutes, rounded down, under an hour", () => {
    assert.equal(timeLeftText(59 * MIN + 59_000), "59m");
    assert.equal(timeLeftText(12 * MIN), "12m");
  });

  it("never goes below zero", () => {
    assert.equal(timeLeftText(30_000), "0m");
    assert.equal(timeLeftText(-MIN), "0m");
  });
});
