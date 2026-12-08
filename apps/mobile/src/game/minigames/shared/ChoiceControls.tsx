import {
  type ChoiceMark,
  choiceMark,
} from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import { Pressable, StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import type { ControlsProps } from "@/game/controlsProps";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** Marks after the round: the pick right or wrong, and the answer shown. */
export const MARK_COLOR: Record<ChoiceMark, string> = {
  right: colors.player,
  wrong: colors.rival,
  reveal: colors.accent,
};

/**
 * The picking layout the choice minigames share: the round's options side by
 * side (two by two when there are four), picked by a tap.
 */
export function ChoiceControls({
  round,
  phase,
  outcome,
  onSubmit,
  locked = false,
}: ControlsProps) {
  const live = phase === "playing" && !locked;
  // Before the first round the choices stay blank so they don't give the sample away.
  const waiting = phase === "idle" || phase === "countdown";
  const { code, dir } = round.answerLang;
  const options = round.options ?? [];

  return (
    <View style={styles.row}>
      {options.map((option) => {
        const mark = choiceMark(option, round, outcome);
        const reading = waiting ? undefined : round.readings?.[option];

        return (
          <Pressable
            key={`${round.promptId}-${option}`}
            accessibilityRole="button"
            accessibilityState={{ disabled: !live }}
            disabled={!live}
            onPress={() => onSubmit(option)}
            style={({ pressed }) => [
              styles.choice,
              options.length === 4 && styles.oneOfFour,
              mark && { backgroundColor: MARK_COLOR[mark] },
              pressed && styles.pressed,
            ]}
          >
            <LangText
              t={{ text: waiting ? " " : option, lang: code, dir, reading }}
              numberOfLines={reading == null ? 1 : 2}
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
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  choice: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: 6,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  // Two to a row: wider than a third of it, so the third option wraps.
  oneOfFour: { flexBasis: "40%" },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  text: { fontSize: 24, color: colors.ink, textAlign: "center" },
});
