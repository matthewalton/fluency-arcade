import { typedInput } from "@fluency-arcade/core/game/minigames/typing-race/raceInput";
import { isWrongScript } from "@fluency-arcade/core/lib/script";
import type { Script } from "@fluency-arcade/core/packs/types";
import { useRef, useState } from "react";

import { keepCaretAtEnd } from "./raceCaret";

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

  const onInput = () => {
    const input = inputRef.current;

    if (!input) {
      return;
    }

    const composing = composingRef.current;
    const change = typedInput(input.value, composing, script);

    // The hint stays until a word is finished on the right keyboard.
    if (change.keyboard === "wrong") {
      setCaught((n) => n + 1);
    } else if (change.keyboard === "right") {
      setCaught(0);
    }

    const rest = onType(change.value, composing);

    if (rest !== input.value) {
      input.value = rest;
    }

    // Moving the caret mid-syllable would break the keyboard's composition.
    if (!composing) {
      keepCaretAtEnd(input);
    }
  };

  const enter = () => {
    if (isWrongScript(typed, script)) {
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
