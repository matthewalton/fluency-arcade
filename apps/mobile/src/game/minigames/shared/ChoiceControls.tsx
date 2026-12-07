import {
  type ChoiceMark,
  choiceMark,
} from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import { Pressable, StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import type { ControlsProps } from "@/game/controlsProps";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** Marks after the round: the pick right or wrong, and the answer shown. */
const MARK_COLOR: Record<ChoiceMark, string> = {
  right: colors.player,
  wrong: colors.rival,
  reveal: colors.accent,
};

/** Gap Guard's controls: the round's options side by side, picked by a tap. */
export function ChoiceControls({
  round,
  phase,
  outcome,
  onSubmit,
}: ControlsProps) {
  const live = phase === "playing";
  // Before the first round the choices stay blank so they don't give the sample away.
  const waiting = phase === "idle" || phase === "countdown";
  const { code, dir } = round.answerLang;

  return (
    <View style={styles.row}>
      {(round.options ?? []).map((option) => {
        const mark = choiceMark(option, round, outcome);

        return (
          <Pressable
            key={`${round.promptId}-${option}`}
            accessibilityRole="button"
            accessibilityState={{ disabled: !live }}
            disabled={!live}
            onPress={() => onSubmit(option)}
            style={({ pressed }) => [
              styles.choice,
              mark && { backgroundColor: MARK_COLOR[mark] },
              pressed && styles.pressed,
            ]}
          >
            <LangText
              t={{ text: waiting ? " " : option, lang: code, dir }}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={styles.text}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  choice: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: 6,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  text: { fontSize: 24, color: colors.ink, textAlign: "center" },
});
