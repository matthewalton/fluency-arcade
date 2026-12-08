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
  const reduceMotion = useReduceMotion();
  const shake = useShake(wrongKey, reduceMotion);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // What is typed, and whether the last Enter was on the wrong keyboard;
  // the countdown's typing is its own, cleared when the run starts.
  const [typed, setTyped] = useState({ phase, text: "", caught: false });
  const current = typed.phase === phase;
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

    if (isWrongScript(answer, script)) {
      setTyped({ phase, text: answer, caught: true });

      return;
    }

    if (onAnswer(answer)) {
      setTyped({ phase, text: "", caught: false });
    }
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
            onChangeText={(next) => {
              if (inGame) {
                setTyped({
                  phase,
                  text: next,
                  caught: caught && isWrongScript(next, script),
                });
              }
            }}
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
