import { Pressable, StyleSheet, Text, View } from "react-native";

import { BORDER, colors, fonts } from "@/theme/theme";

/** A one-of-several switch: its options side by side, the chosen one gold. */
export function ToggleRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /** The group's name, for screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={styles.row}
    >
      {options.map((option) => {
        const on = option.value === value;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(option.value)}
            style={[styles.option, on && styles.optionOn]}
          >
            <Text style={[styles.label, on && styles.labelOn]}>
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
  labelOn: { color: colors.ink },
});
