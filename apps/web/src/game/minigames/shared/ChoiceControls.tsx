"use client";

import type { Outcome, Round } from "@fluency-arcade/core/game/types";
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";

import { WordWithReading } from "@/components/LangSpan";
import { ChoiceButton, type ChoiceMark } from "@/components/ui/ChoiceButton";
import { numberKey } from "@/lib/keys";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { FIT_STEPS_CHOICE, useFitText } from "@/lib/useFitText";

import type { ControlsProps } from "../../types";

import styles from "@/features/duel/game.module.css";

const NO_OPTIONS: string[] = [];

/**
 * The keys of a choice minigame's options inside `rowRef`: number keys 1–9
 * pick one while the round is live, and the arrow keys move between them. A
 * live round with nothing focused (the last pick's option went disabled)
 * puts focus on the first option, so the arrow keys and Enter work at once.
 */
export function useChoiceKeys(
  rowRef: RefObject<HTMLElement | null>,
  live: boolean,
  options: readonly string[],
  onSubmit: (answer: string) => void,
) {
  useArrowFocus(rowRef);
  const submitFromEffect = useEffectEvent(onSubmit);

  useEffect(() => {
    if (!live) {
      return;
    }

    if (document.activeElement === document.body) {
      rowRef.current
        ?.querySelector<HTMLButtonElement>("button")
        ?.focus({ preventScroll: true });
    }

    const onKey = (e: globalThis.KeyboardEvent) => {
      const n = numberKey(e, options.length);

      if (n !== undefined) {
        submitFromEffect(options[n - 1]);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [rowRef, live, options]);
}

/**
 * How an option is marked once the round resolved. The pick is judged by the
 * answer, not the reason: in versus a round can be won by the other player
 * after this one picked wrong.
 */
export function choiceMark(
  option: string,
  round: Round,
  outcome: Outcome | null,
): ChoiceMark | undefined {
  if (!outcome) {
    return undefined;
  }

  if (option === outcome.given) {
    return option === round.reveal.text ? "right" : "wrong";
  }

  if (option === round.reveal.text) {
    return "reveal";
  }

  return undefined;
}

/**
 * The picking layout shared by the choice minigames: the options in a row
 * (two by two when there are four, on a phone), picked by tap, keys 1 to 9,
 * or the arrow keys and Enter.
 */
export function ChoiceControls({
  round,
  phase,
  outcome,
  onSubmit,
  locked = false,
}: ControlsProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const options = round.options ?? NO_OPTIONS;
  // Versus: after a pick the options stay locked until the round's result arrives.
  const live = phase === "playing" && !locked;
  // Before the first round the choices stay blank so they don't give the sample away.
  const waiting = phase === "idle" || phase === "countdown";

  // One shared size for the row, so a short option doesn't look oddly large
  // next to a long one that had to shrink.
  useFitText(
    () =>
      buttonRefs.current.filter((el): el is HTMLButtonElement => el != null),
    () => buttonRefs.current[0]?.clientWidth ?? 0,
    [round.promptId],
    FIT_STEPS_CHOICE,
  );

  useChoiceKeys(rowRef, live, options, onSubmit);

  return (
    <div
      ref={rowRef}
      className={
        options.length === 4
          ? `${styles.choiceRow} ${styles.choiceRowFour}`
          : styles.choiceRow
      }
    >
      {options.map((option, i) => (
        <ChoiceButton
          key={`${round.promptId}-${option}`}
          ref={(el) => {
            buttonRefs.current[i] = el;
          }}
          keyNumber={i + 1}
          mark={choiceMark(option, round, outcome)}
          className={styles.choiceButton}
          lang={round.answerLang.code}
          dir={round.answerLang.dir}
          disabled={!live}
          onClick={() => onSubmit(option)}
        >
          {waiting ? (
            "\u00A0"
          ) : (
            <WordWithReading text={option} reading={round.readings?.[option]} />
          )}
        </ChoiceButton>
      ))}
    </div>
  );
}
