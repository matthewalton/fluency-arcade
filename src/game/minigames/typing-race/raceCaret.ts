/**
 * Where the hidden race input's caret goes after each change. A plain
 * function with no React; relative imports keep it loadable by `node --test`.
 */

/** The parts of the race input the caret fix reads and moves. */
export type CaretField = Pick<
  HTMLInputElement,
  "value" | "selectionStart" | "selectionEnd" | "setSelectionRange"
>;

/**
 * Chromium can leave the caret at the start of the field after a letter is
 * committed as text rather than typed as a key (an accent from a dead key
 * or an IME), so the next letter would land in front of the word.
 */
export function keepCaretAtEnd(input: CaretField) {
  const end = input.value.length;

  if (input.selectionStart !== end || input.selectionEnd !== end) {
    input.setSelectionRange(end, end);
  }
}
