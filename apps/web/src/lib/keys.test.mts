/**
 * Unit tests for the keys every screen shares: number keys that pick an
 * option or card, and when Escape leaves a duel.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { leavesOnEscape, numberKey } from "./keys.ts";

const press = (key: string, held: Partial<Record<string, boolean>> = {}) => ({
  key,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  repeat: false,
  ...held,
});

describe("numberKey", () => {
  it("reads 1 to the number of options", () => {
    assert.equal(numberKey(press("1"), 4), 1);
    assert.equal(numberKey(press("4"), 4), 4);
  });

  it("ignores numbers past the last option, 0 and other keys", () => {
    assert.equal(numberKey(press("5"), 4), undefined);
    assert.equal(numberKey(press("0"), 4), undefined);
    assert.equal(numberKey(press("a"), 4), undefined);
    assert.equal(numberKey(press("12"), 20), undefined);
  });

  it("ignores a number with Alt, Ctrl or Meta held, so Cmd+1 doesn't answer", () => {
    assert.equal(numberKey(press("1", { metaKey: true }), 4), undefined);
    assert.equal(numberKey(press("1", { ctrlKey: true }), 4), undefined);
    assert.equal(numberKey(press("1", { altKey: true }), 4), undefined);
  });

  it("ignores a held key's repeats", () => {
    assert.equal(numberKey(press("2", { repeat: true }), 4), undefined);
  });
});

describe("leavesOnEscape", () => {
  it("goes back from the ready screen and game over", () => {
    assert.equal(leavesOnEscape("idle"), true);
    assert.equal(leavesOnEscape("gameOver"), true);
  });

  it("does nothing during the countdown and a live round", () => {
    assert.equal(leavesOnEscape("countdown"), false);
    assert.equal(leavesOnEscape("playing"), false);
    assert.equal(leavesOnEscape("resolving"), false);
  });
});
