/**
 * Unit tests for PACK COVERAGE (#596): per tier, the share of the pack's
 * items answered at least once and the share SOLID now.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Label } from "../wordbook/itemLabel.ts";
import { packCoverage } from "./packCoverage.ts";

const labels = (entries: [string, Label][]) => new Map(entries);

describe("packCoverage", () => {
  it("counts each tier's items, those answered and those SOLID, easiest first", () => {
    const pack = [
      { id: "h1", tier: 3 },
      { id: "e1", tier: 1 },
      { id: "e2", tier: 1 },
      { id: "e3", tier: 1 },
      { id: "n1", tier: 2 },
    ];

    assert.deepEqual(
      packCoverage(
        pack,
        labels([
          ["e1", "solid"],
          ["e2", "new"],
          ["h1", "learning"],
        ]),
      ),
      [
        { tier: 1, size: 3, seen: 2, solid: 1 },
        { tier: 2, size: 1, seen: 0, solid: 0 },
        { tier: 3, size: 1, seen: 1, solid: 0 },
      ],
    );
  });

  it("leaves out retired items and answers of items the pack doesn't know", () => {
    assert.deepEqual(
      packCoverage(
        [
          { id: "a", tier: 1 },
          { id: "old", tier: 1, retired: true },
        ],
        labels([
          ["old", "solid"],
          ["gone", "solid"],
        ]),
      ),
      [{ tier: 1, size: 1, seen: 0, solid: 0 }],
    );
  });
});
