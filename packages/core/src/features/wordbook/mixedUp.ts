import {
  type LangText,
  langText,
  type PromptKind,
  targetText,
} from "../../game/types.ts";
import { withoutClarifier } from "../../lib/matching.ts";
import { askableWords } from "../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../packs/types.ts";
import type { WrongAnswer } from "./wordbook.ts";
import { fold } from "./wordbookFilter.ts";

/** Which side of a word a prompt kind's answer is typed or picked in; null for kinds that aren't a translation. */
function answerSide(kind: PromptKind): "target" | "base" | null {
  switch (kind) {
    case "toTarget":
    case "matchToTarget":
      return "target";
    case "toBase":
    case "matchToBase":
      return "base";
    case "gap":
    case "typing":
      return null;

    default: {
      const unhandled: never = kind;

      throw new Error(`Unknown prompt kind ${String(unhandled)}`);
    }
  }
}

/** A word's accepted answers on one side, folded as search folds them; a meaning's clarifier is optional. */
const acceptedOn = (word: WordItem, side: "target" | "base"): string[] =>
  (side === "target"
    ? [
        word.target,
        ...(word.targetAlt ?? []),
        ...(word.reading ? [word.reading] : []),
      ]
    : word.base.flatMap((b) => [b, withoutClarifier(b)])
  ).map((a) => fold(a.trim()));

/**
 * The other pack item a wrong answer belongs to, as MIXED UP WITH names it:
 * its meaning when the answer was its target word, its target word when the
 * answer was its meaning. Matched ignoring case and accents, as the Wordbook's
 * search does; null when no other askable word accepts it.
 */
export function mixedUpWith(
  pack: LanguagePack,
  itemId: string,
  answer: WrongAnswer,
): LangText | null {
  const side = answerSide(answer.kind);

  if (!side) {
    return null;
  }

  const given = fold(answer.given.trim());
  const word = askableWords(pack).find(
    (w) => w.id !== itemId && acceptedOn(w, side).includes(given),
  );

  if (!word) {
    return null;
  }

  return side === "target"
    ? langText(pack.meta.base, word.base[0])
    : targetText(pack.meta.target, word);
}
