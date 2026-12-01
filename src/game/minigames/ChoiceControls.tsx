"use client";

import { useEffect, useRef } from "react";
import styles from "@/components/game.module.css";
import { Button } from "@/components/ui/Button";
import { ChoiceButton, type ChoiceMark } from "@/components/ui/ChoiceButton";
import { strings } from "@/i18n/strings";
import { FIT_STEPS_CHOICE, useFitText } from "@/lib/useFitText";
import type { ControlsProps } from "../types";

const NO_OPTIONS: string[] = [];

/**
 * The picking layout shared by the choice minigames: the options in a row
 * (two by two when there are four, on a phone), picked by tap or keys 1 to 9.
 */
export function ChoiceControls({ round, phase, outcome, onSubmit, onStart, locked = false }: ControlsProps) {
  const startRef = useRef<HTMLButtonElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const options = round.options ?? NO_OPTIONS;
  // Versus: after a pick the options stay locked until the round's result arrives.
  const live = phase === "playing" && !locked;
  // START on the ready screen lives on the board; this one is play again.
  const showStart = phase === "gameOver";
  // Before the first round the choices stay blank so they don't give the sample away.
  const waiting = phase === "idle" || phase === "countdown";

  useEffect(() => {
    if (phase === "gameOver") startRef.current?.focus();
  }, [phase]);

  // One shared size for the row, so a short option doesn't look oddly large
  // next to a long one that had to shrink.
  useFitText(
    () => buttonRefs.current.filter((el): el is HTMLButtonElement => el != null),
    () => buttonRefs.current[0]?.clientWidth ?? 0,
    [round.promptId],
    FIT_STEPS_CHOICE,
  );

  // Number keys 1–9 pick an option.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const n = Number.parseInt(e.key, 10);
      if (n >= 1 && n <= options.length) onSubmit(options[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live, options, onSubmit]);

  // The pick is judged by the answer, not the reason: in versus a round can be
  // won by the other player after this one picked wrong.
  const markOf = (option: string): ChoiceMark | undefined => {
    if (!outcome) return undefined;
    if (option === outcome.given) return option === round.reveal.text ? "right" : "wrong";
    if (option === round.reveal.text) return "reveal";
    return undefined;
  };

  return (
    <div className={styles.choiceArea}>
      <div className={options.length === 4 ? `${styles.choiceRow} ${styles.choiceRowFour}` : styles.choiceRow}>
        {options.map((option, i) => (
          <ChoiceButton
            key={`${round.promptId}-${option}`}
            ref={(el) => {
              buttonRefs.current[i] = el;
            }}
            keyNumber={i + 1}
            mark={markOf(option)}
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
      {showStart && (
        <Button ref={startRef} variant="primary" className={styles.goldButton} onClick={onStart}>
          {strings.start}
        </Button>
      )}
    </div>
  );
}
