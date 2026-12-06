import { isAcceptedAnswer } from "../../../lib/matching.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";

/** Every way the word is written in the target language. */
const forms = (word: WordItem) => [word.target, ...(word.targetAlt ?? [])];

/**
 * Whether two words are the same answer to a player: answer matching accepts a
 * target form or a meaning of one as an answer for the other. Minigames use it
 * to keep a second right answer off the screen.
 */
export function sameAnswer(
  pack: LanguagePack,
  a: WordItem,
  b: WordItem,
): boolean {
  const { target, base } = pack.meta;
  const share = (x: readonly string[], y: readonly string[], lang: string) =>
    x.some((text) => isAcceptedAnswer(text, y, pack.matching, lang)) ||
    y.some((text) => isAcceptedAnswer(text, x, pack.matching, lang));

  return (
    share(forms(a), forms(b), target.code) || share(a.base, b.base, base.code)
  );
}
