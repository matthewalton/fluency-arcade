import { StyleSheet } from "react-native";

import { colors, fonts } from "@/theme/theme";

/** The account menu's rows, shared by its SOUND row and the rest. */
export const menuStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  grow: { flex: 1 },
  rowName: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.ink,
  },
});
