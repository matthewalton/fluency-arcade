import { Pressable, StyleSheet, Text, View } from "react-native";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { colors, fonts } from "@/theme/theme";

/** The options in rows of `cols`, the last row's gaps left empty. */
function rowsOf<T>(options: readonly T[], cols: number): (T | null)[][] {
  return Array.from({ length: Math.ceil(options.length / cols) }, (_, r) =>
    Array.from({ length: cols }, (_, c) => options.at(r * cols + c) ?? null),
  );
}

/**
 * One of ORDER AND FILTERS' groups, as the web's: its capital label over
 * joined toggles, `cols` to a row, the chosen one teal. Choosing another
 * ticks (ADR 0016).
 */
export function FilterGroup<T extends string>({
  label,
  cols,
  options,
  value,
  onChange,
  nameOf,
}: {
  label: string;
  cols: number;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  nameOf: (option: T) => string;
}) {
  const playSound = usePlaySound();

  return (
    <View style={styles.field}>
      <Text style={styles.label} importantForAccessibility="no">
        {label.toUpperCase()}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={styles.grid}
      >
        {/* Index keys: the rows are fixed while shown. */}
        {rowsOf(options, cols).map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((option, c) =>
              option == null ? (
                <View key={`gap${c}`} style={styles.gap} />
              ) : (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: option === value }}
                  onPress={() => {
                    if (option !== value) {
                      playSound("toggle");
                    }

                    onChange(option);
                  }}
                  style={[styles.option, option === value && styles.optionOn]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.name, option === value && styles.nameOn]}
                  >
                    {nameOf(option)}
                  </Text>
                </Pressable>
              ),
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 3,
    color: colors.ink,
  },
  // The ink behind the toggles shows through the gaps as their joins.
  grid: {
    gap: 3,
    backgroundColor: colors.ink,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  row: { flexDirection: "row", gap: 3 },
  gap: { flex: 1 },
  option: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 34,
    paddingHorizontal: 2,
    backgroundColor: colors.board,
  },
  optionOn: { backgroundColor: colors.player },
  name: { fontFamily: fonts.pixel, fontSize: 12, color: colors.ink },
  nameOn: { fontFamily: fonts.pixelBold },
});
