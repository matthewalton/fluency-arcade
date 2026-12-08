/**
 * Unit tests for the Progress page's URL (#596): the window switch is
 * `?window=`, 4 WEEKS when it is missing or unknown; the breakdown
 * table's switch (#605) is `?by=`, GAME when missing or unknown.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { progressHref, readBy, readWindow } from "./progressUrl.ts";

describe("readWindow", () => {
  it("reads the window, 4 WEEKS when missing or unknown", () => {
    assert.equal(readWindow({ window: "3m" }), "3m");
    assert.equal(readWindow({ window: ["all", "3m"] }), "all");
    assert.equal(readWindow({}), "4w");
    assert.equal(readWindow({ window: "1y" }), "4w");
  });
});

describe("readBy", () => {
  it("reads the breakdown, GAME when missing or unknown", () => {
    assert.equal(readBy({ by: "difficulty" }), "difficulty");
    assert.equal(readBy({ by: ["prompt", "game"] }), "prompt");
    assert.equal(readBy({}), "game");
    assert.equal(readBy({ by: "tier" }), "game");
  });
});

describe("progressHref", () => {
  it("leaves 4 WEEKS out of the URL", () => {
    assert.equal(progressHref("4w"), "/wordbook/progress");
    assert.equal(progressHref("all"), "/wordbook/progress?window=all");
  });

  it("keeps the breakdown, leaving GAME out", () => {
    assert.equal(progressHref("4w", "game"), "/wordbook/progress");
    assert.equal(progressHref("4w", "prompt"), "/wordbook/progress?by=prompt");
    assert.equal(
      progressHref("3m", "difficulty"),
      "/wordbook/progress?window=3m&by=difficulty",
    );
  });
});
