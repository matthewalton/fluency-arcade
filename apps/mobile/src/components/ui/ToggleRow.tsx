import { Pressable, StyleSheet, Text, View } from "react-native";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { BORDER, colors, fonts } from "@/theme/theme";

/** The options in rows of `cols`, the last row's gaps left empty. */
function rowsOf<T>(options: readonly T[], cols: number): (T | null)[][] {
  return Array.from({ length: Math.ceil(options.length / cols) }, (_, r) =>
    Array.from({ length: cols }, (_, c) => options.at(r * cols + c) ?? null),
  );
}

/**
 * A one-of-several switch: its options side by side, the chosen one gold
 * (or teal). Choosing another ticks (ADR 0016). With `cols` the options
 * wrap into rows of that many, joined by ink lines, as the Wordbook's
 * filters.
 */
export function ToggleRow<T extends string>({
  label,
  options,
  value,
  onChange,
  onBoard = false,
  tone = "gold",
  cols,
}: {
  /** The group's name, for screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** On the light board, where the options are in ink; otherwise on the dark grid. */
  onBoard?: boolean;
  tone?: "gold" | "teal";
  /** Smaller options, this many to a row in a joined grid. */
  cols?: number;
}) {
  const playSound = usePlaySound();
  const grid = cols != null;

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={grid ? styles.grid : [styles.row, onBoard && styles.rowOnBoard]}
    >
      {/* Index keys: the rows are fixed while shown. */}
      {rowsOf(options, cols ?? options.length).map((row, r) => (
        <View key={r} style={grid ? styles.gridRow : styles.line}>
          {row.map((option, c) => {
            if (option == null) {
              return <View key={`gap${c}`} style={styles.gap} />;
            }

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
                style={[
                  styles.option,
                  grid && styles.optionSmall,
                  on && (tone === "teal" ? styles.onTeal : styles.onGold),
                ]}
              >
                <Text
                  numberOfLines={grid ? 1 : undefined}
                  style={
                    grid
                      ? [styles.small, on && styles.smallOn]
                      : [styles.label, (on || onBoard) && styles.labelInk]
                  }
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderWidth: BORDER, borderColor: colors.line },
  rowOnBoard: { borderColor: colors.ink },
  line: { flexDirection: "row" },
  // The ink behind the options shows through the gaps as their joins.
  grid: {
    gap: 3,
    backgroundColor: colors.ink,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  gridRow: { flexDirection: "row", gap: 3 },
  gap: { flex: 1 },
  option: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  optionSmall: {
    minHeight: 34,
    paddingHorizontal: 2,
    backgroundColor: colors.board,
  },
  onGold: { backgroundColor: colors.accent },
  onTeal: { backgroundColor: colors.player },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.board,
  },
  labelInk: { color: colors.ink },
  small: { fontFamily: fonts.pixel, fontSize: 12, color: colors.ink },
  smallOn: { fontFamily: fonts.pixelBold },
});
