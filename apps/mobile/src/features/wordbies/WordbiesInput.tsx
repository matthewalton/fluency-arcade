import type { WordbiesPhase } from "@fluency-arcade/core/features/wordbies/wordbies";
import type { AnswerLang } from "@fluency-arcade/core/game/types";
import { isWrongScript } from "@fluency-arcade/core/lib/script";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";

import { useAnnounce } from "@/lib/useAnnounce";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { BORDER, colors, fonts } from "@/theme/theme";

import { LockBar, Locked, useShake } from "./WrongAnswer";

/** An answer is typed as it is: nothing capitalised, corrected or filled in. */
const PLAIN_TEXT = {
  autoCapitalize: "none",
  autoCorrect: false,
  spellCheck: false,
  autoComplete: "off",
  returnKeyType: "go",
} as const;

/**
 * The one answer input under the scene (`Wd53AApp`): the keyboard's Enter
 * sends what is typed and clears it, and the keyboard stays up. A wrong
 * answer shakes it and locks it for the stun, with LOCKED beside it; an
 * answer on the wrong keyboard is caught as in Word Strike, with the
 * switch-keyboard hint, and isn't sent.
 */
export function WordbiesInput({
  phase,
  answerLang,
  wrongKey,
  answered,
  onAnswer,
}: {
  phase: WordbiesPhase;
  answerLang: AnswerLang;
  /** Counts wrong answers: each one replays the shake and the lock. */
  wrongKey: number;
  /** Counts answers judged this run, right or wrong: each one empties the field. */
  answered: number;
  /** Sends an answer to be judged; one sent during a wrong answer's stun is ignored. */
  onAnswer: (given: string) => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const shake = useShake(wrongKey, reduceMotion);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // What is typed for this entry, and whether its last Enter was on the
  // wrong keyboard. Each judged answer (and GO, after the countdown's
  // typing) starts a new entry, empty: the field's text is derived from it,
  // as Word Strike's is from its prompt, so React always sends the empty
  // text to the native field.
  const entry = `${phase}:${answered}`;
  const [typed, setTyped] = useState({ entry, text: "", caught: false });
  const current = typed.entry === entry;
  const text = current ? typed.text : "";
  const caught = current && typed.caught;
  const { script, name: language, code, dir } = answerLang;
  const inGame = phase === "countdown" || phase === "playing";
  const hint = caught ? t("switchKeyboard", { language }) : undefined;

  useAnnounce(hint);

  // The keyboard opens on START (the countdown), so the scene has settled
  // above it before the first Wordbie walks in.
  useEffect(() => {
    if (inGame) {
      inputRef.current?.focus();
    }
  }, [inGame]);

  const enter = (answer: string) => {
    if (phase !== "playing" || !answer.trim()) {
      return;
    }

    // Not judged: the field keeps the answer, with the switch-keyboard hint.
    if (isWrongScript(answer, script)) {
      setTyped({ entry, text: answer, caught: true });

      return;
    }

    onAnswer(answer);
  };

  return (
    <View style={styles.strip}>
      <View style={styles.typeRow}>
        <Animated.View
          style={[styles.field, { transform: [{ translateX: shake }] }]}
        >
          <TextInput
            ref={inputRef}
            accessibilityLabel={t("inputLabel")}
            accessibilityLanguage={code}
            value={text}
            onChangeText={(next) =>
              setTyped({
                entry,
                text: next,
                caught: caught && isWrongScript(next, script),
              })
            }
            // The keyboard's own text: a fast typist's Enter can land before the last letter is in state.
            onSubmitEditing={(e) => enter(e.nativeEvent.text)}
            // Enter sends the answer and the keyboard stays up for the next.
            submitBehavior="submit"
            placeholder={t("hintTypeIn", { language })}
            placeholderTextColor={colors.muted}
            // Play again mounts the input mid-game: the native prop opens the keyboard with it.
            autoFocus={inGame}
            {...PLAIN_TEXT}
            style={[styles.input, { writingDirection: dir }]}
          />
          {wrongKey > 0 && <LockBar key={wrongKey} still={reduceMotion} />}
        </Animated.View>
        {wrongKey > 0 && <Locked key={wrongKey} />}
      </View>
      {hint && (
        <Text accessibilityLiveRegion="polite" style={styles.hint}>
          {hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  typeRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  field: { flex: 1, minWidth: 0 },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontFamily: fonts.words,
    fontSize: 22,
    color: colors.ink,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  hint: {
    marginTop: 6,
    fontFamily: fonts.words,
    fontSize: 14,
    color: colors.wrongInk,
  },
});
