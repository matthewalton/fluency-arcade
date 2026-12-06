/**
 * Unit tests for remembering that the keyboard tip was shown.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { keyboardTipMemory } from "./keyboardTip.ts";

/** A working local storage, as a plain map. */
function fakeStorage() {
  const items = new Map<string, string>();

  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

const blocked = () => {
  throw new Error("storage blocked");
};

describe("keyboardTipMemory", () => {
  it("hasn't seen the tip on a fresh device", () => {
    const tip = keyboardTipMemory(fakeStorage);

    assert.equal(tip.seen("ko"), false);
  });

  it("remembers the tip per language", () => {
    const storage = fakeStorage();
    const tip = keyboardTipMemory(() => storage);

    tip.remember("ko");
    assert.equal(tip.seen("ko"), true);
    assert.equal(tip.seen("ja"), false);
  });

  it("still knows after the page reloads", () => {
    const storage = fakeStorage();

    keyboardTipMemory(() => storage).remember("ko");
    assert.equal(keyboardTipMemory(() => storage).seen("ko"), true);
  });

  it("with storage blocked, shows the tip again next visit but not twice in one", () => {
    const tip = keyboardTipMemory(blocked);

    assert.equal(tip.seen("ko"), false);
    tip.remember("ko");
    assert.equal(tip.seen("ko"), true);
    assert.equal(keyboardTipMemory(blocked).seen("ko"), false);
  });
});
