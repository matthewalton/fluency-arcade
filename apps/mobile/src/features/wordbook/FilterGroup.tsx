import { StyleSheet, Text, View } from "react-native";

import { ToggleRow } from "@/components/ui/ToggleRow";
import { colors, fonts } from "@/theme/theme";

/**
 * One of ORDER AND FILTERS' groups, as the web's: its capital label over
 * the shared switch in rows of `cols`, the chosen one teal.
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
  return (
    <View style={styles.field}>
      <Text style={styles.label} importantForAccessibility="no">
        {label.toUpperCase()}
      </Text>
      <ToggleRow
        label={label}
        options={options.map((option) => ({
          value: option,
          label: nameOf(option),
        }))}
        value={value}
        onChange={onChange}
        tone="teal"
        cols={cols}
      />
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
});
