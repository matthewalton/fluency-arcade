/**
 * Unit tests for FOCUS TODAY's focus items (#599): which DUE and LEARNING
 * items to practise, and in which way.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import { focusItems } from "./focusItems.ts";
import type { FocusKind } from "./weakSpot.ts";
import type { LabelledItem } from "./wordbookLabels.ts";

const NOW = new Date("2026-12-08T12:00:00Z");

const due = (itemId: string, recall: number): LabelledItem => ({
  itemId,
  label: { label: "due", recall, missedAt: null },
  lastAt: NOW,
  nextDue: NOW,
});

const learning = (itemId: string, dueIso: string): LabelledItem => ({
  itemId,
  label: { label: "learning", due: new Date(dueIso) },
  lastAt: NOW,
  nextDue: NOW,
});

const other = (itemId: string, label: "new" | "solid"): LabelledItem => ({
  itemId,
  label: label === "new" ? { label, answers: 1 } : { label, stability: 30 },
  lastAt: NOW,
  nextDue: NOW,
});

const row = (
  itemId: string,
  promptKind: PromptKind,
  outcome: Reason = "wrong",
  hoursAgo = 1,
): AnswerRow => ({
  itemId,
  promptKind,
  outcome,
  at: new Date(NOW.getTime() - hoursAgo * 3_600_000),
});

const anyAskable = (_kind: FocusKind, ids: readonly string[]) => ids;

describe("focusItems", () => {
  it("picks DUE items, lowest recall first, then LEARNING, soonest due first, up to 5", () => {
    const items = [
      learning("l1", "2026-12-10T00:00:00Z"),
      due("d1", 0.8),
      other("n1", "new"),
      learning("l2", "2026-12-09T00:00:00Z"),
      due("d2", 0.3),
      other("s1", "solid"),
      due("d3", 0.5),
      learning("l3", "2026-12-12T00:00:00Z"),
    ];
    const rows = items.map((i) => row(i.itemId, "toTarget"));

    assert.deepEqual(
      focusItems({ items, rows, weak: null, askable: anyAskable })?.itemIds,
      ["d2", "d3", "d1", "l2", "l1"],
    );
  });

  it("is null with nothing DUE or LEARNING", () => {
    assert.equal(
      focusItems({
        items: [other("n1", "new"), other("s1", "solid")],
        rows: [row("n1", "toTarget"), row("s1", "toTarget")],
        weak: null,
        askable: anyAskable,
      }),
      null,
    );
  });

  it("with a weak spot, picks only items answered in it, in its way", () => {
    const pick = focusItems({
      items: [due("d1", 0.1), due("g1", 0.5), learning("g2", "2026-12-09")],
      rows: [
        row("d1", "toTarget"),
        row("g1", "gap"),
        row("g2", "gap", "correct"),
      ],
      weak: "gap",
      askable: anyAskable,
    });

    assert.deepEqual(pick, { kind: "gap", itemIds: ["g1", "g2"] });
  });

  it("counts both matching kinds under Matching pairs", () => {
    assert.deepEqual(
      focusItems({
        items: [due("m1", 0.1), due("w1", 0.2)],
        rows: [row("m1", "matchToBase"), row("w1", "toBase")],
        weak: "matching",
        askable: anyAskable,
      }),
      { kind: "matching", itemIds: ["m1"] },
    );
  });

  it("picks only items its way can ask", () => {
    const words = new Set(["w1", "w2"]);

    assert.deepEqual(
      focusItems({
        items: [due("g1", 0.1), due("w1", 0.2), due("w2", 0.3)],
        rows: [row("g1", "toBase"), row("w1", "toBase"), row("w2", "toBase")],
        weak: "toBase",
        askable: (kind, ids) =>
          kind === "gap" ? [] : ids.filter((id) => words.has(id)),
      })?.itemIds,
      ["w1", "w2"],
    );
  });

  it("with no weak spot, takes the way most focus items were last missed in", () => {
    const pick = focusItems({
      items: [due("a", 0.1), due("b", 0.2), due("c", 0.3)],
      rows: [
        // a: missed in gap long ago, then last missed English to Korean.
        row("a", "gap", "wrong", 5),
        row("a", "toTarget", "timeout", 2),
        row("b", "toTarget", "wrong", 3),
        row("b", "toBase", "correct", 1),
        row("c", "toBase", "wrong", 1),
      ],
      weak: null,
      askable: anyAskable,
    });

    assert.deepEqual(pick, { kind: "toTarget", itemIds: ["a", "b", "c"] });
  });

  it("with no misses at all, takes the first way that can ask the most", () => {
    const pick = focusItems({
      items: [learning("l1", "2026-12-09"), learning("l2", "2026-12-10")],
      rows: [row("l1", "toTarget", "correct"), row("l2", "gap", "correct")],
      weak: null,
      askable: (kind, ids) => (kind === "gap" ? ids.slice(1) : ids),
    });

    assert.deepEqual(pick, { kind: "toBase", itemIds: ["l1", "l2"] });
  });
});
