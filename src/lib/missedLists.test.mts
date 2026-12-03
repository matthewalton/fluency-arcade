/**
 * Unit tests for the missed lists one read returns: the missed items per
 * prompt kind asked for.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { missedListsOf } from "./missedLists.ts";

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
