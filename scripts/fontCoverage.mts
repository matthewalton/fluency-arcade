/**
 * Which characters a pack's text uses that no words font draws (ADR 0003).
 * A font's coverage is its codepoints as hex ranges ("0020-007E", "AC00"),
 * as `src/fonts/coverage.json` lists them.
 */
import { z } from "zod";

/** `src/fonts/coverage.json`: the fill font's coverage, and each pack words font's by family. */
export const coverageSchema = z.strictObject({
  fill: z.array(z.string()),
  words: z.record(z.string(), z.array(z.string())),
});

/** Every string inside a piece of pack JSON, depth first. */
export function textsIn(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }

  if (typeof value === "object" && value !== null) {
    return Object.values(value).flatMap(textsIn);
  }

  return [];
}

const contains = (ranges: readonly string[], codepoint: number) =>
  ranges.some((range) => {
    const [from, to = from] = range.split("-");

    return codepoint >= parseInt(from, 16) && codepoint <= parseInt(to, 16);
  });

/** Every character in `texts` that none of `fonts` covers, once each, in order of first use. Control characters draw nothing and are skipped. */
export function uncoveredCharacters(
  texts: readonly string[],
  fonts: readonly (readonly string[])[],
): string[] {
  const missing = new Set<string>();

  for (const text of texts) {
    for (const char of text) {
      const codepoint = char.codePointAt(0) ?? 0;

      if (
        codepoint >= 0x20 &&
        !missing.has(char) &&
        !fonts.some((font) => contains(font, codepoint))
      ) {
        missing.add(char);
      }
    }
  }

  return [...missing];
}

/** Coverage ranges as a CSS `unicode-range` value, the fill face's in `src/fonts/fill.ts`. */
export const cssUnicodeRange = (ranges: readonly string[]): string =>
  ranges.map((range) => `U+${range}`).join(", ");
