import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

/**
 * A 2pt dotted line, the web's `2px dotted` rule. iOS draws a dotted border
 * only when all four sides have one, so a dotted box shows only its top edge
 * through a 2pt window.
 */
export function DottedRule({
  color,
  style,
}: {
  color: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.rule, style]}>
      <View style={[styles.box, { borderColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  rule: { height: 2, overflow: "hidden" },
  box: {
    height: 4,
    marginHorizontal: -2,
    borderWidth: 2,
    borderStyle: "dotted",
  },
});
