import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, GRID_CELL } from "@/theme/theme";

/** The dark grid that covers every screen: the game is the screen, not a box on it. */
function GridBackground() {
  const { width, height } = useWindowDimensions();

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* Index keys: the lines are fixed while shown. */}
      {Array.from({ length: Math.ceil(width / GRID_CELL) }, (_, i) => (
        <View key={`x${i}`} style={[styles.down, { left: i * GRID_CELL }]} />
      ))}
      {Array.from({ length: Math.ceil(height / GRID_CELL) }, (_, i) => (
        <View key={`y${i}`} style={[styles.across, { top: i * GRID_CELL }]} />
      ))}
    </View>
  );
}

/** A screen's frame: the dark grid, clear of the notch and the home bar. */
export function Screen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <GridBackground />
      <View
        style={[
          styles.frame,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screen },
  frame: { flex: 1, paddingHorizontal: 16 },
  down: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: colors.gridLine,
  },
  across: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.gridLine,
  },
});
