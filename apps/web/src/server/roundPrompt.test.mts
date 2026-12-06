/**
 * Unit tests for the server's check that a round names a real prompt of the pack.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { kindAsks, namesPrompt, packPrompts } from "./roundPrompt.ts";

const prompts = packPrompts({
  words: [{ id: "w1" }, { id: "w2" }],
  gaps: [{ id: "g1", tests: "w2" }],
});
const round = (promptKind: string, promptId: string, itemId: string) =>
  ({ promptKind, promptId, itemId }) as Parameters<typeof namesPrompt>[1];

describe("a round's prompt", () => {
  it("is a word asked as itself in the translate and match kinds", () => {
    assert.ok(namesPrompt(prompts, round("toTarget", "w1", "w1")));
    assert.ok(namesPrompt(prompts, round("matchToTarget", "w1", "w1")));
    assert.ok(!namesPrompt(prompts, round("toBase", "w1", "w2")));
    assert.ok(!namesPrompt(prompts, round("toBase", "w9", "w9")));
  });

  it("is a gap sentence under the item it tests", () => {
    assert.ok(namesPrompt(prompts, round("gap", "g1", "w2")));
    assert.ok(!namesPrompt(prompts, round("gap", "g1", "w1")));
  });

  it("is a typed word or a typed gap sentence in Typing race", () => {
    assert.ok(namesPrompt(prompts, round("typing", "w1", "w1")));
    assert.ok(namesPrompt(prompts, round("typing", "g1", "w2")));
    assert.ok(!namesPrompt(prompts, round("typing", "g1", "w1")));
    assert.ok(!namesPrompt(prompts, round("typing", "w1", "w2")));
  });
});

describe("which items a prompt kind asks", () => {
  it("is words for translate and match, gap-tested items for gap, both for typing", () => {
    assert.deepEqual(
      (
        [
          "toTarget",
          "toBase",
          "matchToTarget",
          "matchToBase",
          "gap",
          "typing",
        ] as const
      ).map(kindAsks),
      ["word", "word", "word", "word", "gap", "both"],
    );
  });
});
