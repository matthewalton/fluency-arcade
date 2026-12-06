/**
 * How Typing race judges one word: plain functions with no React, so they
 * can be tested with `node --test`.
 */

/** How one character of the current word shows: typed right or wrong, still to type, being composed, or typed past the word's end. */
export type CharMark = "right" | "wrong" | "todo" | "composing" | "extra";

export interface MarkedChar {
  ch: string;
  mark: CharMark;
}

/**
 * Characters as the player sees them. NFC, so an accent typed as a
 * combining mark is the same letter as the shown one.
 */
const chars = (text: string): string[] => Array.from(text.normalize("NFC"));

/**
 * A finished word is right only when it is the shown word exactly: accents,
 * capitals and attached punctuation too. The text is on screen, so spelling
 * is the skill; Word Strike's lenient answer judge doesn't apply.
 */
export const isRightWord = (shown: string, typed: string): boolean =>
  typed.normalize("NFC") === shown.normalize("NFC");

/**
 * The current word's characters with their marks. `composing` is the
 * syllable the keyboard is still composing at the end of `typed`: it shows
 * in place of the shown characters it covers and isn't judged yet.
 */
export function wordMarks(
  shown: string,
  typed: string,
  composing: string,
): MarkedChar[] {
  const want = chars(shown);
  const all = chars(typed);
  const judged = all.length - chars(composing).length;
  const marks: MarkedChar[] = want.map((ch, i) =>
    i >= all.length
      ? { ch, mark: "todo" }
      : i >= judged
        ? { ch: all[i], mark: "composing" }
        : { ch, mark: all[i] === ch ? "right" : "wrong" },
  );

  return [
    ...marks,
    ...all.slice(want.length).map((ch, i): MarkedChar => ({
      ch,
      mark: want.length + i >= judged ? "composing" : "extra",
    })),
  ];
}

/**
 * What the input holds, split into the words a space (or several) has
 * finished and the word still being typed. Nothing finishes while the
 * keyboard is composing a syllable: Space finishes the word once it ends.
 */
export function splitTyped(
  value: string,
  composing: string,
): { finished: string[]; rest: string } {
  if (composing) {
    return { finished: [], rest: value };
  }

  const parts = value.split(/\s/u);
  const rest = parts.pop() ?? "";

  return { finished: parts.filter(Boolean), rest };
}
