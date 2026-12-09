/**
 * Unit tests for the room screen's leaving effect: the room is left when
 * the screen goes, by any way out, and not before.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { leaveOnExit } from "./leaveOnExit.ts";

describe("leaveOnExit", () => {
  it("doesn't leave the room while the screen is open", () => {
    let left = 0;

    leaveOnExit(() => left++);
    assert.equal(left, 0);
  });

  it("leaves the room when the screen goes (the effect's cleanup)", () => {
    let left = 0;
    const cleanup = leaveOnExit(() => left++);

    cleanup();
    assert.equal(left, 1);
  });
});
