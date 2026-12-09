/**
 * Unit tests for BACK: the screen the player came from, as the swipe back
 * and Android's back button go, or the screen's parent when the app opened
 * straight onto it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { goBack } from "./goBack.ts";

/** A router that notes what it was asked to do. */
function router(history: boolean) {
  const calls: string[] = [];

  return {
    calls,
    canGoBack: () => history,
    back: () => void calls.push("back"),
    dismissTo: (href: unknown) => void calls.push(`dismissTo ${String(href)}`),
  };
}

describe("goBack", () => {
  it("goes back to the screen the player came from", () => {
    const r = router(true);

    goBack(r, "/play");
    assert.deepEqual(r.calls, ["back"]);
  });

  it("goes to the parent when there is no screen to go back to", () => {
    const r = router(false);

    goBack(r, "/play");
    assert.deepEqual(r.calls, ["dismissTo /play"]);
  });
});
