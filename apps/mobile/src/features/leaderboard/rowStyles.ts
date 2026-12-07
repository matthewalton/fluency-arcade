import { StyleSheet } from "react-native";

import { colors, fonts } from "@/theme/theme";

/** One row's height in a board's top 10. */
export const ROW_HEIGHT = 36;

/** What a top-10 row and the viewer's pinned row share: the rank, the username, the rounds and a small button. */
export const rowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: ROW_HEIGHT,
    paddingHorizontal: 6,
  },
  rank: {
    minWidth: 24,
    height: 24,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    lineHeight: 24,
    color: colors.ink,
    textAlign: "center",
  },
  name: {
    flex: 1,
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.ink,
  },
  score: { fontFamily: fonts.pixelBold, fontSize: 17, color: colors.ink },
  button: { minHeight: 32, paddingHorizontal: 10, paddingVertical: 2 },
  buttonLabel: { fontSize: 13, letterSpacing: 1 },
});
