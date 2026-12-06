/**
 * Unit tests for the cap on error reports one page load sends.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { eventCap } from "./eventCap.ts";

describe("eventCap", () => {
  it("lets the first reports through, up to the cap", () => {
    const allow = eventCap(3);

    assert.deepEqual([allow(), allow(), allow()], [true, true, true]);
  });

  it("drops every report past the cap", () => {
    const allow = eventCap(2);

    allow();
    allow();

    assert.deepEqual([allow(), allow()], [false, false]);
  });

  it("keeps a separate count for each cap", () => {
    const first = eventCap(1);
    const second = eventCap(1);

    first();

    assert.equal(second(), true);
  });
});
