/**
 * Unit tests for an item's Wordbook label (#590).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Card } from "../../game/fsrs/cardOf.ts";
import { itemLabel } from "./itemLabel.ts";

const at = (iso: string) => new Date(iso);

/** A card that is not due: remembered well, last answer right. */
const card = (over: Partial<Card> = {}): Card => ({
  recall: 0.97,
  stability: 8,
  due: at("2026-12-10T10:00:00Z"),
  lastRight: true,
  lastMissedAt: null,
  ...over,
});

describe("itemLabel", () => {
  it("is DUE when its one card's recall is under 90%, with the recall chance", () => {
    assert.deepEqual(itemLabel([card({ recall: 0.82 })], 6), {
      label: "due",
      recall: 0.82,
      missedAt: null,
    });
  });

  it("is DUE when its last answer was a miss, with when it was missed", () => {
    const missed = at("2026-12-04T09:00:00Z");

    assert.deepEqual(
      itemLabel(
        [card({ recall: 0.95, lastRight: false, lastMissedAt: missed })],
        6,
      ),
      { label: "due", recall: 0.95, missedAt: missed },
    );
  });

  it("is DUE through one card only, when its other cards are solid", () => {
    const label = itemLabel(
      [card({ stability: 40 }), card({ stability: 30, recall: 0.85 })],
      12,
    );

    assert.equal(label.label, "due");
  });

  it("reads the lowest recall and the latest miss among its due cards", () => {
    const older = at("2026-12-01T09:00:00Z");
    const newer = at("2026-12-03T09:00:00Z");

    assert.deepEqual(
      itemLabel(
        [
          card({ recall: 0.7 }),
          card({ recall: 0.9, lastRight: false, lastMissedAt: older }),
          card({ recall: 0.93, lastRight: false, lastMissedAt: newer }),
        ],
        9,
      ),
      { label: "due", recall: 0.7, missedAt: newer },
    );
  });

  it("is DUE before NEW: a miss on the first answer is due", () => {
    const missed = at("2026-12-04T09:00:00Z");

    assert.equal(
      itemLabel([card({ lastRight: false, lastMissedAt: missed })], 1).label,
      "due",
    );
  });

  it("is NEW with fewer than 3 answers, none due", () => {
    assert.deepEqual(itemLabel([card()], 2), { label: "new", answers: 2 });
  });

  it("is SOLID when every card's stability is 21 days or more, with the lowest", () => {
    assert.deepEqual(
      itemLabel([card({ stability: 21 }), card({ stability: 50 })], 8),
      { label: "solid", stability: 21 },
    );
  });

  it("is LEARNING when a card is under 21 days, with the soonest due", () => {
    const soon = at("2026-12-09T10:00:00Z");

    assert.deepEqual(
      itemLabel(
        [card({ stability: 40 }), card({ stability: 20.9, due: soon })],
        5,
      ),
      { label: "learning", due: soon },
    );
  });

  it("needs a card", () => {
    assert.throws(() => itemLabel([], 3));
  });
});
