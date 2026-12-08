/**
 * Unit tests for an account's due cards and their order (#598).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PromptKind, Reason } from "../types.ts";
import { dueCards, dueIdsOf, isDueCards } from "./dueCards.ts";

const now = new Date("2026-12-07T12:00:00Z");
const row = (
  itemId: string,
  promptKind: PromptKind,
  outcome: Reason,
  iso: string,
) => ({ itemId, promptKind, outcome, at: new Date(iso) });
const keys = (cards: { itemId: string; promptKind: PromptKind }[]) =>
  cards.map((c) => `${c.itemId}:${c.promptKind}`);

describe("dueCards", () => {
  it("keeps one card per item and prompt kind, only the due ones", () => {
    const cards = dueCards(
      [
        // Missed this morning: due, in toTarget only.
        row("w1", "toTarget", "wrong", "2026-12-07T09:00:00Z"),
        row("w1", "toBase", "correct", "2026-12-07T09:01:00Z"),
        // Right once, weeks ago: recall has fallen under 90%.
        row("w2", "toTarget", "correct", "2026-11-01T09:00:00Z"),
        // Right just now: not due.
        row("w3", "toTarget", "correct", "2026-12-07T11:59:00Z"),
      ],
      now,
    );

    assert.deepEqual(keys(cards), ["w1:toTarget", "w2:toTarget"]);
  });

  it("never counts Typing race answers", () => {
    assert.deepEqual(
      dueCards([row("w1", "typing", "timeout", "2026-12-07T09:00:00Z")], now),
      [],
    );
  });

  it("deals missed cards first, most recently missed first, then lowest recall chance", () => {
    const cards = dueCards(
      [
        row("old", "toTarget", "correct", "2026-09-01T09:00:00Z"),
        row("older", "toTarget", "correct", "2026-06-01T09:00:00Z"),
        row("missedEarly", "gap", "timeout", "2026-12-06T09:00:00Z"),
        row("missedLate", "gap", "wrong", "2026-12-07T09:00:00Z"),
        // Missed long ago, right since, now slipping: not a missed card.
        row("slipping", "toBase", "wrong", "2026-10-01T09:00:00Z"),
        row("slipping", "toBase", "correct", "2026-10-01T09:05:00Z"),
      ],
      now,
    );

    assert.deepEqual(keys(cards).slice(0, 2), [
      "missedLate:gap",
      "missedEarly:gap",
    ]);
    assert.deepEqual(
      cards.slice(2).map((c) => c.recall),
      cards
        .slice(2)
        .map((c) => c.recall)
        .toSorted((a, b) => a - b),
    );
    assert.equal(cards.length, 5);
  });

  it("breaks ties by item id", () => {
    const cards = dueCards(
      [
        row("b", "toTarget", "wrong", "2026-12-07T09:00:00Z"),
        row("a", "toTarget", "wrong", "2026-12-07T09:00:00Z"),
      ],
      now,
    );

    assert.deepEqual(keys(cards), ["a:toTarget", "b:toTarget"]);
  });
});

describe("dueIdsOf", () => {
  it("lists the due items in the prompt kinds asked for, in due order, each once", () => {
    const cards = [
      { itemId: "a", promptKind: "toBase", recall: 0 },
      { itemId: "b", promptKind: "gap", recall: 0.1 },
      { itemId: "c", promptKind: "toTarget", recall: 0.2 },
      { itemId: "a", promptKind: "toTarget", recall: 0.3 },
    ] as const;

    assert.deepEqual(dueIdsOf(cards, ["toTarget", "toBase"]), ["a", "c"]);
  });
});

describe("isDueCards", () => {
  it("accepts due cards read from the server", () => {
    assert.equal(
      isDueCards([{ itemId: "w1", promptKind: "toTarget", recall: 0.8 }]),
      true,
    );
    assert.equal(isDueCards([]), true);
  });

  it("refuses anything else", () => {
    assert.equal(isDueCards(null), false);
    assert.equal(isDueCards({ itemId: "w1" }), false);
    assert.equal(isDueCards([{ itemId: "w1", promptKind: "toTarget" }]), false);
    assert.equal(
      isDueCards([{ itemId: "w1", promptKind: "shouting", recall: 0.8 }]),
      false,
    );
    assert.equal(
      isDueCards([{ itemId: 1, promptKind: "toTarget", recall: 0.8 }]),
      false,
    );
  });
});
