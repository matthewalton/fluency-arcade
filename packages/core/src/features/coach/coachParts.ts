/**
 * The pieces of what Stik the stats coach says, shared by the web app and
 * the mobile app: interface copy with a pack word set into it.
 */

import type { LangText } from "../../game/types.ts";

/**
 * A piece of a tip's text: interface copy, or a pack word tagged with its
 * language, in rival ink (a missed word) or with `good`, player ink (a word
 * the player has got down).
 */
export type CoachPart = string | (LangText & { good?: boolean });

/**
 * The `{word}` argument when formatting a tip's message: it formats as the
 * slot itself, which `withWord` then fills with the tagged pack word.
 */
export const WORD_SLOT = { word: "{word}" };

/** A tip's copy with its `{word}` replaced by the pack word. */
export function withWord(copy: string, word: LangText): CoachPart[] {
  const [before = "", after = ""] = copy.split("{word}");

  return [before, word, after];
}

/** A tip's text with the word note after it, as a second sentence; null adds nothing. */
export const withNote = (
  text: readonly CoachPart[],
  note: string | null,
): CoachPart[] => (note ? [...text, ` ${note}`] : [...text]);
