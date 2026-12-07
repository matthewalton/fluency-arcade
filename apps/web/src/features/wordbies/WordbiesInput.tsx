import type { WordbiesPhase } from "@fluency-arcade/core/features/wordbies/wordbies";
import type { AnswerLang } from "@fluency-arcade/core/game/types";
import { isWrongScript } from "@fluency-arcade/core/lib/script";
import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";

import { TextInput } from "@/components/ui/TextInput";

import styles from "../duel/game.module.css";
import k from "../duel/keyboard.module.css";
import w from "./wordbies.module.css";

/**
 * The one answer input under the scene (round 53, `Wd53ADeskWrong`): Enter
 * sends what is typed and clears it. A wrong answer shakes it and locks it
 * for the stun, with LOCKED beside it; an answer on the wrong keyboard is
 * caught as in Word Strike, with the switch-keyboard hint, and isn't sent.
 */
export function WordbiesInput({
  phase,
  answerLang,
  wrongKey,
  onAnswer,
}: {
  phase: WordbiesPhase;
  answerLang: AnswerLang;
  /** Counts wrong answers: each one replays the shake and the lock. */
  wrongKey: number;
  /** Sends an answer; false while the stun still locks the input. */
  onAnswer: (given: string) => boolean;
}) {
  const t = useTranslations();

  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [caught, setCaught] = useState(false);
  const { script, name: language } = answerLang;
  // Typing is allowed during the countdown so the input holds focus; GO empties it.
  const freshKey =
    phase === "countdown" ? "countdown" : phase === "playing" ? "play" : null;

  const enter = () => {
    const input = inputRef.current;
    const value = input?.value ?? "";

    if (!input || phase !== "playing" || !value.trim()) {
      return;
    }

    if (isWrongScript(value, script)) {
      setCaught(true);

      return;
    }

    if (onAnswer(value)) {
      input.value = "";
    }
  };

  const onInput = () => {
    if (caught && !isWrongScript(inputRef.current?.value ?? "", script)) {
      setCaught(false);
    }
  };

  return (
    <div className={`${styles.controlStrip} ${w.strip}`}>
      <div className={w.typeRow}>
        {/* The two shakes are alike; taking turns replays it on every wrong answer. */}
        <span
          data-focus-field
          className={`${styles.answerField} ${w.field} ${wrongKey ? (wrongKey % 2 ? w.wrong : w.wrongAgain) : ""}`}
        >
          <TextInput
            ref={inputRef}
            label={t("inputLabel")}
            freshKey={freshKey}
            onEnter={enter}
            onInput={onInput}
            className={styles.answerInput}
            lang={answerLang.code}
            dir={answerLang.dir}
            placeholder={t("hintTypeIn", { language })}
            disabled={phase !== "countdown" && phase !== "playing"}
            aria-describedby={caught ? hintId : undefined}
          />
          {wrongKey > 0 && (
            <span key={wrongKey} className={w.lockBar} aria-hidden="true" />
          )}
        </span>
        {wrongKey > 0 && (
          <span key={`locked-${wrongKey}`} className={w.locked} role="status">
            {t("wordbies.locked")}
          </span>
        )}
        <span className={w.enterKey} aria-hidden="true">
          {t("wordbies.enterKey")}
        </span>
      </div>
      {caught && (
        <p id={hintId} className={k.hint} role="status">
          {t("switchKeyboard", { language })}
        </p>
      )}
    </div>
  );
}
