import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(
  new URL("./coach.module.css", import.meta.url),
  "utf8",
);

// Each character's 1ms animation starts after a delay of i × --coach-char. Past about
// 1s, delay + 1ms rounds so the final progress lands just under 1, and a step that
// jumps at the end floors it back to 0: the last characters stall, then pop in (#325).
// A step that jumps at the start shows the character from its start, whatever the rounding.
test("each coach character shows from the start of its own animation", () => {
  const rule = css.match(/\.char\s*\{[^}]*animation:\s*coachType([^;]*);/);

  assert.ok(rule, "the typing rule animates .char with coachType");
  assert.match(rule[1], /steps\(1,\s*(start|jump-start)\)/);
});
