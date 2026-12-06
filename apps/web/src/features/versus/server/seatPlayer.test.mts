/**
 * Unit tests for who takes a versus seat: accounts only.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { VERSUS } from "@fluency-arcade/core/config/game";

import { seatPlayerOf } from "./seatPlayer.ts";

describe("seatPlayerOf", () => {
  it("refuses a guest: no session, no seat", () => {
    assert.equal(seatPlayerOf(null), null);
  });

  it("seats an account with its id and its name", () => {
    assert.deepEqual(seatPlayerOf({ id: "u1", name: " Ana " }), {
      userId: "u1",
      name: "Ana",
    });
  });

  it("cuts a long name to fit", () => {
    const name = "x".repeat(VERSUS.maxNameLength + 5);

    assert.equal(
      seatPlayerOf({ id: "u1", name })?.name,
      name.slice(0, VERSUS.maxNameLength),
    );
  });

  it("gives an account with a blank name no name", () => {
    assert.deepEqual(seatPlayerOf({ id: "u1", name: "  " }), {
      userId: "u1",
      name: null,
    });
  });
});
