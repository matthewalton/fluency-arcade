import { useRef, useState } from "react";

import { isWrongScript } from "@/lib/script";
import type { Script } from "@/packs/types";

import { splitTyped } from "./raceWord";

/**
 * The hidden input's handlers: each change goes to the run with the syllable
 * being composed, and the input keeps only the word still being typed. A
 * word typed on the wrong keyboard (none of the language's letters) isn't
 * finished or counted, and the hint shows; the clock keeps running, so it
 * can't pause the run. The input is hidden, so the player only ever types at
 * its end: the caret is put back there after each change.
 */
export function useRaceInput({
  script,
  typed,
  onType,
  onEnter,
}: {
  script: Script;
  /** The current word as the run holds it. */
  typed: string;
  onType: (value: string, composing: string) => string;
  onEnter: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const composingRef = useRef("");
  // Words caught on the wrong keyboard in a row; a word on the right one clears it.
  const [caught, setCaught] = useState(0);
  const isWrong = (word: string) => isWrongScript(word, script);

  const onInput = () => {
    const input = inputRef.current;

    if (!input) {
      return;
    }

    const composing = composingRef.current;
    const { finished } = splitTyped(input.value, composing);
    const wrong = finished.find(isWrong);

    // The hint stays until a word is finished on the right keyboard.
    if (wrong !== undefined) {
      setCaught((n) => n + 1);
    } else if (finished.length > 0) {
      setCaught(0);
    }

    const rest = onType(wrong ?? input.value, composing);

    if (rest !== input.value) {
      input.value = rest;
    }

    // Moving the caret mid-syllable would break the keyboard's composition.
    if (!composing) {
      keepCaretAtEnd(input);
    }
  };

  const enter = () => {
    if (isWrong(typed)) {
      setCaught((n) => n + 1);

      return;
    }

    onEnter();

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const onComposingChange = (composing: string) => {
    composingRef.current = composing;
    onInput();
  };

  return { inputRef, caught, onInput, onEnter: enter, onComposingChange };
}

/**
 * Chromium can leave the caret at the start of the field after a letter is
 * committed as text rather than typed as a key (an accent from a dead key
 * or an IME), so the next letter would land in front of the word.
 */
function keepCaretAtEnd(input: HTMLInputElement) {
  const end = input.value.length;

  if (input.selectionStart !== end || input.selectionEnd !== end) {
    input.setSelectionRange(end, end);
  }
}
