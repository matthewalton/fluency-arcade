/**
 * Unit tests for the Wordbook's due counts (#603): items DUE now, and items
 * coming due within the next 24 hours.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dueForecast } from "./dueForecast.ts";
import type { ItemLabel } from "./itemLabel.ts";

const NOW = new Date("2026-12-08T12:00:00Z");
const HOUR = 3_600_000;
const inHours = (h: number) => new Date(NOW.getTime() + h * HOUR);

const due: ItemLabel = { label: "due", recall: 0.5, missedAt: null };
const fresh: ItemLabel = { label: "new", answers: 1 };

const item = (label: ItemLabel, nextDueInHours: number) => ({
  label,
  nextDue: inHours(nextDueInHours),
});

describe("dueForecast", () => {
  it("counts the items labelled DUE as due now", () => {
    assert.deepEqual(dueForecast([item(due, -5), item(due, 30)], NOW), {
      due: 2,
      tomorrow: 0,
    });
  });

  it("counts an item not due whose soonest card comes due in the next 24 hours", () => {
    assert.deepEqual(
      dueForecast([item(fresh, 1), item(fresh, 24), item(fresh, 25)], NOW),
      { due: 0, tomorrow: 2 },
    );
  });

  it("leaves out an item whose card was scheduled before now but is not due yet", () => {
    assert.deepEqual(dueForecast([item(fresh, -1), item(fresh, 0)], NOW), {
      due: 0,
      tomorrow: 0,
    });
  });

  it("never counts a DUE item as due tomorrow", () => {
    assert.deepEqual(dueForecast([item(due, 3)], NOW), {
      due: 1,
      tomorrow: 0,
    });
  });

  it("is zero for no items", () => {
    assert.deepEqual(dueForecast([], NOW), { due: 0, tomorrow: 0 });
  });
});
