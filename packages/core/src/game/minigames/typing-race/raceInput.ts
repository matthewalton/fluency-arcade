/**
 * What each change of Typing race's input does, for the controller that
 * owns the keyboard, and a mistyped word as the review shows it. Plain
 * functions with no React, so they can be tested with `node --test`.
 */
import { RACE } from "../../../config/game.ts";
import { isWrongScript } from "../../../lib/script.ts";
import { findItem } from "../../../packs/index.ts";
import type { LanguagePack, Script } from "../../../packs/types.ts";
import type { RaceState } from "./race.ts";
import type { RaceMiss } from "./raceRounds.ts";
import { splitTyped } from "./raceWord.ts";

/**
 * What the run is given for a change of the input. A word finished on the
 * wrong keyboard (none of the language's letters) isn't finished or counted:
 * `value` is that word alone, still being typed, and `keyboard` is "wrong",
 * so the hint shows. The clock keeps running, so it can't pause the run.
 * "right" is a word finished on the right keyboard, which clears the hint;
 * null while no word is finished.
 */
export function typedInput(
  value: string,
  composing: string,
  script: Script,
): { value: string; keyboard: "wrong" | "right" | null } {
  const { finished } = splitTyped(value, composing);
  const wrong = finished.find((word) => isWrongScript(word, script));

  if (wrong !== undefined) {
    return { value: wrong, keyboard: "wrong" };
  }

  return { value, keyboard: finished.length > 0 ? "right" : null };
}

/** Whether more text is to be dealt: fewer than half a deal's words are left ahead once this change's words are finished. */
export function runsLow(
  state: RaceState,
  value: string,
  composing: string,
): boolean {
  const { finished } = splitTyped(value, composing);

  return (
    state.words.length - state.done.length - finished.length <
    RACE.wordsAhead / 2
  );
}

/** What was typed, letter by letter: wrong where it isn't the shown word's letter. */
export function typedLetters(
  shown: string,
  typed: string,
): { ch: string; right: boolean }[] {
  const want = Array.from(shown.normalize("NFC"));

  return Array.from(typed.normalize("NFC")).map((ch, i) => ({
    ch,
    right: want[i] === ch,
  }));
}

/** A miss's meaning in the base language: a sentence's translation, or the word item's first meanings. */
export function missMeaning(pack: LanguagePack, miss: RaceMiss): string {
  if (miss.piece.translation != null) {
    return miss.piece.translation;
  }

  const item = findItem(pack, miss.piece.itemId);

  return item?.kind === "word" ? item.base.slice(0, 3).join(" / ") : "";
}
