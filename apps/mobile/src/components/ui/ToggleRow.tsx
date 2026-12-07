import { Pressable, StyleSheet, Text, View } from "react-native";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { BORDER, colors, fonts } from "@/theme/theme";

/** A one-of-several switch: its options side by side, the chosen one gold. Choosing another ticks (ADR 0016). */
export function ToggleRow<T extends string>({
  label,
  options,
  value,
  onChange,
  onBoard = false,
}: {
  /** The group's name, for screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** On the light board, where the options are in ink; otherwise on the dark grid. */
  onBoard?: boolean;
}) {
  const playSound = usePlaySound();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.row, onBoard && styles.rowOnBoard]}
    >
      {options.map((option) => {
        const on = option.value === value;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              if (!on) {
                playSound("toggle");
              }

              onChange(option.value);
            }}
            style={[styles.option, on && styles.optionOn]}
          >
            <Text style={[styles.label, (on || onBoard) && styles.labelInk]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", borderWidth: BORDER, borderColor: colors.line },
  rowOnBoard: { borderColor: colors.ink },
  option: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  optionOn: { backgroundColor: colors.accent },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.board,
  },
  labelInk: { color: colors.ink },
});
