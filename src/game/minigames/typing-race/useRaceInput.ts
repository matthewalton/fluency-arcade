import { useRef, useState } from "react";

import { isWrongScript } from "@/lib/script";
import type { Script } from "@/packs/types";

import { splitTyped } from "./raceWord";

/**
 * The hidden input's handlers: each change goes to the run with the syllable
 * being composed, and the input keeps only the word still being typed. A
 * word typed on the wrong keyboard (none of the language's letters) isn't
 * finished or counted, and the hint shows; the clock keeps running, so it
 * can't pause the run.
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
    const wrong = splitTyped(input.value, composing).finished.find(isWrong);

    setCaught((n) => (wrong === undefined ? 0 : n + 1));

    const rest = onType(wrong ?? input.value, composing);

    if (rest !== input.value) {
      input.value = rest;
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
