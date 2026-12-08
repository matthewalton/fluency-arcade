/**
 * Unit tests for the Single player doors page (round 53, `Wd53DoorsApp`):
 * which doors it shows, in what order, where each one goes, that their text
 * exists, and when WORDBIES shows an account's best.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en } from "@fluency-arcade/core/i18n/en";

import { bestPlate, DOORS } from "./doors.ts";

/** The English message at a dotted key, or undefined. */
function message(key: string): unknown {
  let node: unknown = en;

  for (const part of key.split(".")) {
    node =
      node !== null && typeof node === "object"
        ? (node as Record<string, unknown>)[part]
        : undefined;
  }

  return node;
}

describe("DOORS", () => {
  it("shows WORDBIES, then MINIGAMES", () => {
    assert.deepEqual(
      DOORS.map((door) => door.id),
      ["wordbies", "minigames"],
    );
  });

  it("opens a Wordbies run from WORDBIES and the minigames area from MINIGAMES", () => {
    assert.deepEqual(
      DOORS.map((door) => door.route),
      ["/wordbies", "/play"],
    );
  });

  it("makes WORDBIES the dark door and MINIGAMES the white card", () => {
    assert.deepEqual(
      DOORS.map((door) => door.light),
      [false, true],
    );
  });

  it("has a name, a line and an action in the interface text for each door", () => {
    for (const door of DOORS) {
      for (const key of [door.name, door.line, door.action]) {
        assert.equal(typeof message(key), "string", key);
      }
    }
  });
});

describe("bestPlate", () => {
  it("shows no plate for a guest or before the best loads", () => {
    assert.equal(bestPlate(undefined), null);
    assert.equal(bestPlate(null), null);
  });

  it("shows an account's best as four digits", () => {
    assert.equal(bestPlate(7), "0007");
    assert.equal(bestPlate(0), "0000");
    assert.equal(bestPlate(1234), "1234");
  });
});
