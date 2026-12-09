/**
 * The letters a Wordbie's tag fills in as it nears Stik (#663), so a player
 * who doesn't know the word still learns it. Plain functions, the same in
 * every app; relative imports keep it loadable by `node --test`.
 */
import { WORDBIES } from "../../config/game.ts";
import type { Wordbie } from "./wordbies.ts";

/** Hermes, the mobile app's engine, has no `Intl.Segmenter`. */
const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** A letter (or digit) the tag can hide; spaces and punctuation always show. */
const isLetter = (grapheme: string) => /[\p{L}\p{N}]/u.test(grapheme);

/**
 * `text`'s letters, by grapheme with `seg`, or by code point without one:
 * Hangul syllables, kana, hanzi and precomposed accented letters are one
 * code point each, so only a separate combining mark comes out on its own.
 */
export const graphemes = (
  text: string,
  seg: Intl.Segmenter | null = segmenter,
): string[] =>
  seg ? Array.from(seg.segment(text), (s) => s.segment) : Array.from(text);

/**
 * How many of a Wordbie's answer letters (`round.reveal`, counted by
 * grapheme) its tag shows at `at`: none for the first `hintFrom` of its walk,
 * then one more at even steps, so the last is still hidden at Stik.
 */
export function hintLetters(wordbie: Wordbie, at: number): number {
  const letters = graphemes(wordbie.round.reveal.text).filter(isLetter).length;
  const from = wordbie.walkMs * WORDBIES.hintFrom;
  const walked = at - wordbie.spawnAt;

  if (letters < 2 || walked < from) {
    return 0;
  }

  const step = (wordbie.walkMs - from) / (letters - 1);

  return Math.min(letters - 1, Math.floor((walked - from) / step) + 1);
}

/** `answer` with each letter after the first `shown` drawn as `_`. */
export function maskedAnswer(answer: string, shown: number): string {
  let letters = 0;

  return graphemes(answer)
    .map((g) => (isLetter(g) && ++letters > shown ? "_" : g))
    .join("");
}

/** A knockout's points: 1, or 0 once its tag shows a letter. */
export const knockoutPoints = (wordbie: Wordbie, at: number): number =>
  hintLetters(wordbie, at) > 0 ? 0 : 1;
