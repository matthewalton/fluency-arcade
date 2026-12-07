/**
 * Unit tests for Gauntlet runs on the server: the check on a run the browser
 * sends, and each mode's best run read from the saved runs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseGauntletRun } from "./gauntletRuns.ts";

const run = {
  id: "0b6f4b8e-2f0c-4a5e-9a51-6f1d2c3b4a59",
  packId: "ko-en",
  mode: "normal",
  rounds: 7,
};

describe("parseGauntletRun", () => {
  it("takes a finished run", () => {
    assert.deepEqual(parseGauntletRun(run), run);
  });

  it("takes a run that survived no rounds", () => {
    assert.deepEqual(parseGauntletRun({ ...run, rounds: 0 }), {
      ...run,
      rounds: 0,
    });
  });

  it("refuses an unknown pack or mode", () => {
    assert.equal(parseGauntletRun({ ...run, packId: "xx-yy" }), null);
    assert.equal(parseGauntletRun({ ...run, mode: "easy" }), null);
  });

  it("refuses a bad id, a negative or fractional score, or extra fields", () => {
    assert.equal(parseGauntletRun({ ...run, id: "1" }), null);
    assert.equal(parseGauntletRun({ ...run, rounds: -1 }), null);
    assert.equal(parseGauntletRun({ ...run, rounds: 1.5 }), null);
    assert.equal(parseGauntletRun({ ...run, userId: "u" }), null);
    assert.equal(parseGauntletRun(null), null);
  });
});
