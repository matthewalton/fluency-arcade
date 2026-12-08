/**
 * Unit tests for Arena's charge and attacks (#515): charge from right
 * answers, attacks sent, the incoming queue cancelling and landing them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import type { Reason } from "@fluency-arcade/core/game/types";

import {
  arenaAttacks,
  attackCounts,
  type AttackKind,
  nextAttacks,
} from "./arenaAttacks.ts";

const T0 = Date.parse("2026-12-07T12:00:00Z");
const FUSE = 10_000;
const ratings = { p1: 1200, p2: 1200 };
const rush = (): AttackKind => "rush";

/** A challenge of `seat`'s, dealt at `start` seconds, decided `took` seconds later; its fuse starts `saying` seconds in (Listening says its word first). */
function round(
  seat: Seat,
  n: number,
  start: number,
  outcome: Reason | null,
  {
    took = 6,
    rating = 1200,
    saying = 0,
  }: { took?: number; rating?: number; saying?: number } = {},
) {
  return {
    seat,
    n,
    outcome,
    startsAt: new Date(T0 + start * 1000),
    resolvedAt: outcome ? new Date(T0 + (start + took) * 1000) : null,
    fuseMs: FUSE,
    deadline: new Date(T0 + (start + saying) * 1000 + FUSE),
    rating,
  };
}

describe("arenaAttacks: charge", () => {
  it("adds 1 charge per right answer", () => {
    const state = arenaAttacks(
      [round("p1", 1, 0, "correct"), round("p1", 2, 10, "correct")],
      ratings,
      rush,
    );

    assert.deepEqual(state.charge, { p1: 2, p2: 0 });
    assert.deepEqual(state.attacks, []);
  });

  it("adds a bonus 1 for a hard challenge or a fast answer, at most 2", () => {
    const hard = arenaAttacks(
      [round("p1", 1, 0, "correct", { rating: 1300 })],
      ratings,
      rush,
    );
    const fast = arenaAttacks(
      [round("p1", 1, 0, "correct", { took: 4 })],
      ratings,
      rush,
    );
    const both = arenaAttacks(
      [round("p1", 1, 0, "correct", { took: 4, rating: 1400 })],
      ratings,
      rush,
    );
    const neither = arenaAttacks(
      [round("p1", 1, 0, "correct", { took: 5, rating: 1299 })],
      ratings,
      rush,
    );

    assert.equal(hard.charge.p1, 2);
    assert.equal(fast.charge.p1, 2);
    assert.equal(both.charge.p1, 2);
    assert.equal(neither.charge.p1, 1);
  });

  it("times a fast answer from the fuse's start, after Listening says its word", () => {
    const listened = arenaAttacks(
      [round("p1", 1, 0, "correct", { took: 7, saying: 3 })],
      ratings,
      rush,
    );
    const slow = arenaAttacks(
      [round("p1", 1, 0, "correct", { took: 8, saying: 3 })],
      ratings,
      rush,
    );

    assert.equal(listened.charge.p1, 2);
    assert.equal(slow.charge.p1, 1);
  });

  it("empties on a miss or a timeout", () => {
    const missed = arenaAttacks(
      [round("p1", 1, 0, "correct"), round("p1", 2, 10, "wrong")],
      ratings,
      rush,
    );
    const slow = arenaAttacks(
      [round("p2", 1, 0, "correct"), round("p2", 2, 10, "timeout")],
      ratings,
      rush,
    );

    assert.equal(missed.charge.p1, 0);
    assert.equal(slow.charge.p2, 0);
  });

  it("ignores a challenge still open", () => {
    const state = arenaAttacks(
      [round("p1", 1, 0, "correct"), round("p1", 2, 10, null)],
      ratings,
      rush,
    );

    assert.equal(state.charge.p1, 1);
  });
});

describe("arenaAttacks: sending", () => {
  it("sends one attack every 3 charge and spends it", () => {
    const kinds: string[] = [];
    const state = arenaAttacks(
      [
        round("p1", 1, 0, "correct"),
        round("p1", 2, 10, "correct", { took: 2 }),
        round("p1", 3, 20, "correct"),
      ],
      ratings,
      (seat, n) => {
        kinds.push(`${seat}:${n}`);

        return "spike";
      },
    );

    assert.equal(state.charge.p1, 1);
    assert.deepEqual(kinds, ["p1:2"]);
    assert.deepEqual(state.attacks, [
      {
        from: "p1",
        n: 2,
        kind: "spike",
        sentAt: T0 + 12_000,
        landsAt: T0 + 17_000,
        cancelledBy: null,
        cancelledAt: null,
      },
    ]);
  });
});

/** p1 sends two attacks: at 12s (lands 17s) and at 30s (lands 35s). */
const twoSent = [
  round("p1", 1, 0, "correct", { took: 2 }),
  round("p1", 2, 10, "correct", { took: 2 }),
  round("p1", 3, 20, "correct"),
  round("p1", 4, 28, "correct", { took: 2 }),
];

describe("arenaAttacks: the incoming queue", () => {
  it("cancels the oldest queued attack on each right answer by the rival", () => {
    const state = arenaAttacks(
      [
        ...twoSent,
        round("p2", 1, 0, "correct", { took: 13 }),
        round("p2", 2, 14, "correct", { took: 17 }),
      ],
      ratings,
      rush,
    );

    assert.deepEqual(
      state.attacks.map((a) => [a.n, a.cancelledBy, a.cancelledAt]),
      [
        [2, 1, T0 + 13_000],
        [4, 2, T0 + 31_000],
      ],
    );
  });

  it("cancels nothing with a miss, or with a right answer once the attack has landed or before it was sent", () => {
    const state = arenaAttacks(
      [
        ...twoSent,
        round("p2", 1, 0, "correct", { took: 11 }),
        round("p2", 2, 12, "wrong", { took: 1 }),
        round("p2", 3, 14, "correct", { took: 4 }),
      ],
      ratings,
      rush,
    );

    assert.deepEqual(
      state.attacks.map((a) => a.cancelledBy),
      [null, null],
    );
  });

  it("cancels one attack per right answer, the oldest still queued", () => {
    const state = arenaAttacks(
      [
        round("p1", 1, 0, "correct", { took: 2 }),
        round("p1", 2, 10, "correct", { took: 2 }),
        round("p1", 3, 12, "correct", { took: 2 }),
        round("p2", 1, 0, "correct", { took: 15 }),
      ],
      ratings,
      rush,
    );

    assert.deepEqual(
      state.attacks.map((a) => [a.n, a.cancelledBy]),
      [
        [2, 1],
        [3, null],
      ],
    );
  });
});

describe("nextAttacks", () => {
  const kinds = (seat: Seat, n: number): AttackKind =>
    seat === "p1" && n % 2 === 0 ? "rush" : "spike";
  /** p1 sends a Rush at 12s (lands 17s) and a Spike at 14s (lands 19s). */
  const sent = arenaAttacks(
    [
      round("p1", 1, 0, "correct", { took: 2 }),
      round("p1", 2, 10, "correct", { took: 2 }),
      round("p1", 3, 12, "correct", { took: 2 }),
    ],
    ratings,
    kinds,
  );

  it("applies nothing while attacks wait in the queue", () => {
    assert.deepEqual(nextAttacks(sent, "p2", [], T0 + 16_000), []);
  });

  it("applies the landed attacks to the next challenge, stacked", () => {
    assert.deepEqual(nextAttacks(sent, "p2", [], T0 + 17_000), ["rush"]);
    assert.deepEqual(nextAttacks(sent, "p2", [], T0 + 20_000), [
      "rush",
      "spike",
    ]);
  });

  it("never applies an attack twice, or one sent by the player", () => {
    assert.deepEqual(nextAttacks(sent, "p2", [["rush"]], T0 + 20_000), [
      "spike",
    ]);
    assert.deepEqual(
      nextAttacks(sent, "p2", [["rush", "spike"]], T0 + 20_000),
      [],
    );
    assert.deepEqual(nextAttacks(sent, "p1", [], T0 + 20_000), []);
  });

  it("applies two landed attacks of one kind in turn", () => {
    const rushes = arenaAttacks(
      [
        round("p1", 1, 0, "correct", { took: 2 }),
        round("p1", 2, 10, "correct", { took: 2 }),
        round("p1", 3, 12, "correct", { took: 2 }),
      ],
      ratings,
      rush,
    );

    assert.deepEqual(nextAttacks(rushes, "p2", [], T0 + 20_000), ["rush"]);
    assert.deepEqual(nextAttacks(rushes, "p2", [["rush"]], T0 + 20_000), [
      "rush",
    ]);
    assert.deepEqual(
      nextAttacks(rushes, "p2", [["rush"], [], ["rush"]], T0 + 20_000),
      [],
    );
  });

  it("never applies a cancelled attack", () => {
    const state = arenaAttacks(
      [
        round("p1", 1, 0, "correct", { took: 2 }),
        round("p1", 2, 10, "correct", { took: 2 }),
        round("p2", 1, 0, "correct", { took: 13 }),
      ],
      ratings,
      rush,
    );

    assert.deepEqual(nextAttacks(state, "p2", [], T0 + 20_000), []);
  });
});

describe("attackCounts", () => {
  it("counts each player's attacks sent, cancelled by the rival and landed", () => {
    const state = arenaAttacks(
      [
        round("p1", 1, 0, "correct", { took: 2 }),
        round("p1", 2, 10, "correct", { took: 2 }),
        round("p1", 3, 12, "correct", { took: 2 }),
        round("p1", 4, 30, "correct", { took: 2 }),
        round("p1", 5, 40, "correct", { took: 2 }),
        round("p2", 1, 0, "correct", { took: 15 }),
      ],
      ratings,
      rush,
    );

    // Sent at 12s (cancelled at 15s), 14s (landed at 19s) and 42s (still queued at 45s).
    assert.deepEqual(attackCounts(state, T0 + 45_000), {
      p1: { sent: 3, cancelled: 1, landed: 1 },
      p2: { sent: 0, cancelled: 0, landed: 0 },
    });
  });
});
