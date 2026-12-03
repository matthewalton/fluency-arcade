"use client";

import { useEffect, useRef } from "react";

import { ChoiceButton, type ChoiceMark } from "@/components/ui/ChoiceButton";
import { FIT_STEPS_CHOICE, useFitText } from "@/lib/useFitText";

import type { ControlsProps, Outcome, Round } from "../types";

import styles from "@/components/game.module.css";

const NO_OPTIONS: string[] = [];

/** Number keys 1–9 pick an option while the round is live. */
export function useNumberKeys(
  live: boolean,
  options: readonly string[],
  onSubmit: (answer: string) => void,
) {
  useEffect(() => {
    if (!live) {
      return;
    }

    const onKey = (e: globalThis.KeyboardEvent) => {
      const n = Number.parseInt(e.key, 10);

      if (n >= 1 && n <= options.length) {
        onSubmit(options[n - 1]);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [live, options, onSubmit]);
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
 * (two by two when there are four, on a phone), picked by tap or keys 1 to 9.
 */
export function ChoiceControls({
  round,
  phase,
  outcome,
  onSubmit,
  locked = false,
}: ControlsProps) {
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

  useNumberKeys(live, options, onSubmit);

  return (
    <div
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
          {waiting ? "\u00A0" : option}
        </ChoiceButton>
      ))}
    </div>
  );
}
