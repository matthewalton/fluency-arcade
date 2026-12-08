import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** The Wordbook's white panel, edged in its teal, holding the list or a message. */
export function Panel({ children }: { children: ReactNode }) {
  return <View style={styles.panel}>{children}</View>;
}

const styles = StyleSheet.create({
  panel: {
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.player,
    boxShadow: pixelShadow(8, colors.player),
  },
});
