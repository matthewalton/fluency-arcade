import type { Script } from "../packs/types.ts";

/** The letters of each script that needs a keyboard of its own; null for Latin. */
const OWN_LETTERS: Record<Script, RegExp | null> = {
  latin: null,
  hangul: /\p{Script=Hangul}/u,
  japanese: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
  han: /\p{Script=Han}/u,
};

/** Whether a script needs a keyboard of its own (anything but Latin). */
export function needsOwnKeyboard(script: Script): boolean {
  return OWN_LETTERS[script] != null;
}

/**
 * Whether an answer was typed on the wrong keyboard: the answer's script
 * needs its own keyboard and the text has letters, but none of that script.
 * Mixed text is judged as normal.
 */
export function isWrongScript(text: string, script: Script): boolean {
  const own = OWN_LETTERS[script];

  return own != null && /\p{L}/u.test(text) && !own.test(text);
}
