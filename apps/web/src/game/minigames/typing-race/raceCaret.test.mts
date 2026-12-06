/**
 * Unit tests for the race input's caret after a change.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type CaretField, keepCaretAtEnd } from "./raceCaret.ts";

/** A text field holding `value` with its caret at `caret`. */
function field(value: string, caret: number): CaretField {
  return {
    value,
    selectionStart: caret,
    selectionEnd: caret,
    setSelectionRange(start, end) {
      this.selectionStart = start;
      this.selectionEnd = end;
    },
  };
}

/** Types text at the caret, as the browser does. */
function typeAt(input: CaretField, text: string) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;

  input.value = input.value.slice(0, start) + text + input.value.slice(end);
  input.setSelectionRange(start + text.length, start + text.length);
}

describe("the race input's caret", () => {
  it("goes back to the end after an accent leaves it at the start", () => {
    // "ó" committed as text, and Chromium put the caret before the word.
    const input = field("camió", 0);

    keepCaretAtEnd(input);
    typeAt(input, "n");

    assert.equal(input.value, "camión");
  });

  it("stays at the end when it is there already", () => {
    const input = field("también", 7);
    let moved = false;

    input.setSelectionRange = () => {
      moved = true;
    };

    keepCaretAtEnd(input);

    assert.equal(moved, false);
  });
});
