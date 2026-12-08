import { isWrongScript } from "@fluency-arcade/core/lib/script";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import type { ControlsProps } from "@/game/controlsProps";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts } from "@/theme/theme";

/** An answer is typed as it is: nothing capitalised, corrected or filled in. */
const PLAIN_TEXT = {
  autoCapitalize: "none",
  autoCorrect: false,
  spellCheck: false,
  autoComplete: "off",
  returnKeyType: "go",
} as const;

/** Word Strike's answer input and GO, with the wrong-keyboard hint under them. */
export function WordStrikeControls({
  round,
  phase,
  onSubmit,
  locked = false,
}: ControlsProps) {
  const t = useTranslations();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // What is typed for this prompt, and how many answers were caught on the
  // wrong keyboard; a new prompt starts empty at 0.
  const [typed, setTyped] = useState({ promptId: "", text: "", tries: 0 });
  // The countdown's typing is its own, cleared when the first prompt shows.
  const promptId = phase === "countdown" ? "countdown" : round.promptId;
  const current = typed.promptId === promptId;
  const text = current ? typed.text : "";
  const tries = current ? typed.tries : 0;
  const { script, name: language, code, dir } = round.answerLang;
  const inGame = phase !== "idle";

  // The keyboard opens on START (the countdown), so the board has settled
  // above it before the first prompt shows, and stays open between rounds.
  useEffect(() => {
    if (inGame) {
      inputRef.current?.focus();
    }
  }, [inGame]);

  const hint =
    tries > 0 && phase === "playing"
      ? t("switchKeyboard", { language })
      : undefined;

  useAnnounce(hint);

  const submit = (answer: string) => {
    if (phase !== "playing" || locked || !answer.trim()) {
      return;
    }

    // Not sent or counted: the fuse keeps burning, so it can't pause a round.
    if (isWrongScript(answer, script)) {
      setTyped({ promptId, text: answer, tries: tries + 1 });

      return;
    }

    onSubmit(answer);
  };

  // The input is never disabled: Android won't open the keyboard for an input
  // that turns editable as it takes focus. Before START it just stays empty,
  // and the countdown's typing is cleared by the first prompt.
  const type = (next: string) => {
    if (inGame) {
      setTyped({
        promptId,
        text: next,
        tries: isWrongScript(next, script) ? tries : 0,
      });
    }
  };

  return (
    <View>
      <View style={styles.row}>
        <TextInput
          ref={inputRef}
          accessibilityLabel={t("inputLabel")}
          accessibilityLanguage={code}
          value={text}
          onChangeText={type}
          // The keyboard's own text: a fast typist's Enter can land before the last letter is in state.
          onSubmitEditing={(e) => submit(e.nativeEvent.text)}
          // Enter sends the answer and the keyboard stays up for the next prompt.
          submitBehavior="submit"
          placeholder={t("hintTypeIn", { language })}
          placeholderTextColor={colors.muted}
          // START AGAIN mounts the input mid-game: the native prop opens the keyboard with it.
          autoFocus={inGame}
          {...PLAIN_TEXT}
          style={[styles.input, { writingDirection: dir }]}
        />
        {/* The answer's own keyboard key also sends it; GO is for a thumb already on the board. */}
        <PixelButton
          label={t("go")}
          silent
          disabled={phase !== "playing" || locked}
          onPress={() => submit(text)}
        />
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
  row: { flexDirection: "row", gap: 10 },
  input: {
    flex: 1,
    minWidth: 0,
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
