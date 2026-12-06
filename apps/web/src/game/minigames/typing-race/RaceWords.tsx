import type { RaceState } from "@fluency-arcade/core/game/minigames/typing-race/race";
import {
  type CharMark,
  wordMarks,
} from "@fluency-arcade/core/game/minigames/typing-race/raceWord";
import type { RefObject } from "react";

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
 * typed; the rest muted. Each word stays whole on its line. In versus, the
 * rival's mark sits before the word they are on.
 */
export function RaceWords({
  state,
  currentRef,
  rivalAt,
}: {
  state: RaceState;
  /** The current word, so the board can keep its line in view. */
  currentRef: RefObject<HTMLSpanElement | null>;
  /** Versus: the word the rival is on (their words finished); absent solo. */
  rivalAt?: number;
}) {
  return state.words.map((word, i) => (
    <Word
      key={i}
      text={word.text}
      i={i}
      state={state}
      currentRef={currentRef}
      rival={i === rivalAt}
    />
  ));
}

/** One word of the text as it stands: still to type, finished, or being typed. */
function Word({
  text,
  i,
  state,
  currentRef,
  rival,
}: {
  text: string;
  i: number;
  state: RaceState;
  currentRef: RefObject<HTMLSpanElement | null>;
  rival: boolean;
}) {
  const { done, typed, composing } = state;
  const at = done.length;
  const finished = done.at(i);
  const mark = rival && <span className={r.rivalCaret} aria-hidden="true" />;

  if (i > at) {
    return (
      <span className={`${r.word} ${r.todo}`}>
        {mark}
        {text}
      </span>
    );
  }

  if (finished) {
    return finished.right ? (
      <span className={`${r.word} ${r.right}`}>
        {mark}
        {text}
      </span>
    ) : (
      <span className={r.word}>
        {mark}
        {/* A letter left untyped in a finished word is a mistake too. */}
        {wordMarks(text, finished.typed, "").map((c, j) => (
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

  const marks = wordMarks(text, typed, composing);
  const caret = Array.from(typed.normalize("NFC")).length;

  return (
    <span ref={currentRef} className={`${r.word} ${r.current}`}>
      {mark}
      {marks.map((c, j) => (
        <span key={j}>
          {j === caret && <span className={r.caret} />}
          <span className={MARK_CLASS[c.mark]}>{c.ch}</span>
        </span>
      ))}
      {caret >= marks.length && <span className={r.caret} />}
    </span>
  );
}
