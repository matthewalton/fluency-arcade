/**
 * Unit tests for what the Arena screen shows of attacks (#515): the
 * incoming queue's slots.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ArenaAttackView } from "./arena.ts";
import { queueBusy, queueSlots } from "./arenaAttackShow.ts";

const attack = (
  id: string,
  sentAt: number,
  cancelledAt: number | null = null,
): ArenaAttackView => ({
  id,
  kind: "rush",
  sentAt,
  landsAt: sentAt + 5_000,
  cancelledAt,
});

describe("queueSlots", () => {
  it("shows each waiting attack in the slot of the seconds left before it lands", () => {
    const slots = queueSlots([attack("a", 0), attack("b", 1_000)], 1_200);

    assert.deepEqual(slots, [
      { id: "a", kind: "rush", seconds: 4, knocked: false },
      { id: "b", kind: "rush", seconds: 5, knocked: false },
    ]);
  });

  it("drops an attack once it has landed", () => {
    assert.deepEqual(queueSlots([attack("a", 0)], 5_000), []);
  });

  it("shows a cancelled attack knocked off its slot for a moment, then drops it", () => {
    const incoming = [attack("a", 0, 3_100)];

    assert.deepEqual(queueSlots(incoming, 3_300), [
      { id: "a", kind: "rush", seconds: 2, knocked: true },
    ]);
    assert.deepEqual(queueSlots(incoming, 4_000), []);
  });
});

describe("queueBusy", () => {
  it("is busy while an attack waits or shows knocked off, even one sent after `now`", () => {
    assert.equal(queueBusy([attack("a", 1_000)], 0), true);
    assert.equal(queueBusy([attack("a", 0)], 4_900), true);
    assert.equal(queueBusy([attack("a", 0, 3_100)], 3_300), true);
  });

  it("is idle once every attack has landed or gone from view", () => {
    assert.equal(queueBusy([], 0), false);
    assert.equal(queueBusy([attack("a", 0)], 5_000), false);
    assert.equal(queueBusy([attack("a", 0, 3_100)], 4_000), false);
  });
});
