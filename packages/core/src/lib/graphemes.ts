/**
 * Splitting text into letters as a player sees them. Core's one use of
 * `Intl.Segmenter`: the mobile app's engine, Hermes, has none, so this falls
 * back to code points there. Relative imports keep it loadable by
 * `node --test`.
 */

const segmenter =
  // eslint-disable-next-line no-restricted-properties -- guarded: falls back to code points when Hermes lacks it.
  typeof Intl.Segmenter === "function"
    ? // eslint-disable-next-line no-restricted-properties -- only reached where it exists.
      new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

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
