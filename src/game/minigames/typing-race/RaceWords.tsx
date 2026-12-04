import type { RefObject } from "react";

import type { RaceState } from "./race";
import { type CharMark, wordMarks } from "./raceWord";

import r from "./race.module.css";

const MARK_CLASS: Record<CharMark, string> = {
  right: r.right,
  wrong: r.wrong,
  todo: r.todo,
  composing: r.composing,
  extra: r.wrong,
};

/**
 * The text's words: finished ones in ink, their wrong letters red on pink;
 * the current word on a pale yellow strip, with the caret after what is
 * typed; the rest muted. Each word stays whole on its line.
 */
export function RaceWords({
  state,
  currentRef,
}: {
  state: RaceState;
  /** The current word, so the board can keep its line in view. */
  currentRef: RefObject<HTMLSpanElement | null>;
}) {
  const { words, done, typed, composing } = state;
  const at = done.length;

  return words.map((word, i) => {
    if (i > at) {
      return (
        <span key={i} className={`${r.word} ${r.todo}`}>
          {word.text}
        </span>
      );
    }

    if (i < at) {
      const finished = done[i];

      return finished.right ? (
        <span key={i} className={`${r.word} ${r.right}`}>
          {word.text}
        </span>
      ) : (
        <span key={i} className={r.word}>
          {/* A letter left untyped in a finished word is a mistake too. */}
          {wordMarks(word.text, finished.typed, "").map((c, j) => (
            <span
              key={j}
              className={MARK_CLASS[c.mark === "todo" ? "wrong" : c.mark]}
            >
              {c.ch}
            </span>
          ))}
        </span>
      );
    }

    const marks = wordMarks(word.text, typed, composing);
    const caret = Array.from(typed.normalize("NFC")).length;

    return (
      <span key={i} ref={currentRef} className={`${r.word} ${r.current}`}>
        {marks.map((c, j) => (
          <span key={j}>
            {j === caret && <span className={r.caret} />}
            <span className={MARK_CLASS[c.mark]}>{c.ch}</span>
          </span>
        ))}
        {caret >= marks.length && <span className={r.caret} />}
      </span>
    );
  });
}
