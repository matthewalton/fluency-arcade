/**
 * Unit tests for the missed lists one read returns: the missed items per
 * prompt kind asked for.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isMissedLists, missedListsOf } from "./missedLists.ts";

describe("missedListsOf", () => {
  it("groups missed items by prompt kind", () => {
    assert.deepEqual(
      missedListsOf(
        ["toTarget", "gap"],
        [
          { itemId: "w1", promptKind: "toTarget" },
          { itemId: "g1", promptKind: "gap" },
          { itemId: "w2", promptKind: "toTarget" },
        ],
      ),
      { toTarget: ["w1", "w2"], gap: ["g1"] },
    );
  });

  it("gives every kind asked for a list, empty when nothing was missed", () => {
    assert.deepEqual(missedListsOf(["toBase", "matchToBase"], []), {
      toBase: [],
      matchToBase: [],
    });
  });

  it("leaves out rows of a kind not asked for", () => {
    assert.deepEqual(
      missedListsOf(["gap"], [{ itemId: "w1", promptKind: "toTarget" }]),
      { gap: [] },
    );
  });
});

describe("isMissedLists", () => {
  it("accepts missed lists read from the server, a kind with no list included", () => {
    assert.equal(isMissedLists({ toTarget: ["w1"], gap: [] }), true);
    assert.equal(isMissedLists({}), true);
  });

  it("refuses anything else", () => {
    assert.equal(isMissedLists(null), false);
    assert.equal(isMissedLists(["w1"]), false);
    assert.equal(isMissedLists({ toTarget: "w1" }), false);
    assert.equal(isMissedLists({ toTarget: [1] }), false);
    assert.equal(isMissedLists({ shouting: ["w1"] }), false);
  });
});
