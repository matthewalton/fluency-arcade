/**
 * Unit tests for working out a card from its answers (FSRS, #598).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cardOf, cardTimeline, isDue } from "./cardOf.ts";

const at = (iso: string) => new Date(iso);
const right = (iso: string) => ({ at: at(iso), right: true });
const miss = (iso: string) => ({ at: at(iso), right: false });

describe("cardOf", () => {
  it("is well remembered just after one right answer, and due again within days", () => {
    const card = cardOf(
      [right("2026-12-01T10:00:00Z")],
      at("2026-12-01T10:01:00Z"),
    );

    assert.ok(card.recall > 0.99, `recall ${card.recall}`);
    assert.ok(
      card.stability > 1 && card.stability < 5,
      `stability ${card.stability}`,
    );
    assert.equal(card.lastRight, true);
    assert.equal(card.lastMissedAt, null);
    assert.equal(isDue(card), false);
  });

  it("is due straight after a miss, even while recall is still high", () => {
    const card = cardOf(
      [right("2026-12-01T10:00:00Z"), miss("2026-12-03T10:00:00Z")],
      at("2026-12-03T10:00:30Z"),
    );

    assert.equal(card.lastRight, false);
    assert.deepEqual(card.lastMissedAt, at("2026-12-03T10:00:00Z"));
    assert.equal(isDue(card), true);
  });

  it("comes due once its recall chance falls under 90%", () => {
    const answers = [right("2026-12-01T10:00:00Z")];
    const soon = cardOf(answers, at("2026-12-02T10:00:00Z"));
    const later = cardOf(answers, at("2026-12-20T10:00:00Z"));

    assert.equal(isDue(soon), false);
    assert.ok(later.recall < 0.9, `recall ${later.recall}`);
    assert.equal(isDue(later), true);
    assert.ok(later.due <= at("2026-12-20T10:00:00Z"));
  });

  it("lasts longer after spaced right answers than after one", () => {
    const once = cardOf(
      [right("2026-12-01T10:00:00Z")],
      at("2026-12-10T10:00:00Z"),
    );
    const spaced = cardOf(
      [
        right("2026-12-01T10:00:00Z"),
        right("2026-12-04T10:00:00Z"),
        right("2026-12-09T10:00:00Z"),
      ],
      at("2026-12-10T10:00:00Z"),
    );

    assert.ok(spaced.stability > once.stability * 2);
    assert.ok(spaced.recall > once.recall);
  });

  it("counts same-day answers as reviews", () => {
    const once = cardOf(
      [miss("2026-12-01T10:00:00Z")],
      at("2026-12-01T12:00:00Z"),
    );
    const again = cardOf(
      [miss("2026-12-01T10:00:00Z"), right("2026-12-01T10:05:00Z")],
      at("2026-12-01T12:00:00Z"),
    );

    assert.notEqual(again.stability, once.stability);
    assert.equal(again.lastRight, true);
    assert.deepEqual(again.lastMissedAt, at("2026-12-01T10:00:00Z"));
  });

  it("replays answers oldest first, whatever order they come in", () => {
    const answers = [
      right("2026-12-01T10:00:00Z"),
      miss("2026-12-05T10:00:00Z"),
      right("2026-12-06T10:00:00Z"),
    ];
    const now = at("2026-12-07T10:00:00Z");

    assert.deepEqual(cardOf(answers.toReversed(), now), cardOf(answers, now));
    assert.equal(cardOf(answers.toReversed(), now).lastRight, true);
  });
});

describe("cardTimeline", () => {
  const answers = [
    right("2026-11-01T10:00:00Z"),
    miss("2026-11-04T10:00:00Z"),
    right("2026-11-10T10:00:00Z"),
  ];

  it("is the card from the answers up to each moment, as cardOf works it out", () => {
    const cardAt = cardTimeline(answers);

    for (const iso of [
      "2026-11-02T00:00:00Z",
      "2026-11-04T10:00:00Z",
      "2026-11-30T00:00:00Z",
    ]) {
      assert.deepEqual(
        cardAt(at(iso)),
        cardOf(
          answers.filter((a) => a.at <= at(iso)),
          at(iso),
        ),
      );
    }
  });

  it("has no card before the first answer", () => {
    assert.equal(cardTimeline(answers)(at("2026-10-31T00:00:00Z")), null);
  });
});
