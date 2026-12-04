/**
 * Unit tests for the wrong answers a Wordbook row shows, read from its round log.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { wrongAnswers } from "./wrongAnswers.ts";

describe("wrongAnswers", () => {
  it("counts each distinct wrong answer per prompt kind, most often given first", () => {
    assert.deepEqual(
      wrongAnswers(
        [
          { kind: "toBase", outcome: "wrong", given: "cat" },
          { kind: "toBase", outcome: "wrong", given: "dog" },
          { kind: "toBase", outcome: "wrong", given: "dog" },
          { kind: "toTarget", outcome: "wrong", given: "dog" },
        ],
        5,
      ),
      [
        { given: "dog", kind: "toBase", count: 2 },
        { given: "cat", kind: "toBase", count: 1 },
        { given: "dog", kind: "toTarget", count: 1 },
      ],
    );
  });

  it("leaves out right answers, timeouts and blank answers, and trims what was typed", () => {
    assert.deepEqual(
      wrongAnswers(
        [
          { kind: "toBase", outcome: "correct", given: "cat" },
          { kind: "toBase", outcome: "timeout", given: null },
          { kind: "toBase", outcome: "wrong", given: "  " },
          { kind: "toBase", outcome: "wrong", given: null },
          { kind: "toBase", outcome: "wrong", given: " cat " },
          { kind: "toBase", outcome: "wrong", given: "cat" },
        ],
        5,
      ),
      [{ given: "cat", kind: "toBase", count: 2 }],
    );
  });

  it("keeps the newer answer first on equal counts, and shows at most the limit", () => {
    assert.deepEqual(
      wrongAnswers(
        [
          { kind: "toBase", outcome: "wrong", given: "new" },
          { kind: "toBase", outcome: "wrong", given: "mid" },
          { kind: "toBase", outcome: "wrong", given: "old" },
        ],
        2,
      ),
      [
        { given: "new", kind: "toBase", count: 1 },
        { given: "mid", kind: "toBase", count: 1 },
      ],
    );
  });
});
