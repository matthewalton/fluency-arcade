import { StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * 3, 2, 1, GO in the board's middle, as every game counts down. `light`
 * draws the numbers over a dark scene (Wordbies' night): light, with the
 * night's pixel shadow.
 */
export function Countdown({
  count,
  light = false,
}: {
  count: number;
  light?: boolean;
}) {
  const t = useTranslations();
  const counting = count > 0 ? String(count) : t("countdownGo");

  useAnnounce(counting);

  return (
    <Text
      accessibilityLiveRegion="assertive"
      style={count > 0 ? [styles.count, light && styles.countLight] : styles.go}
    >
      {counting}
    </Text>
  );
}

const styles = StyleSheet.create({
  count: {
    fontFamily: fonts.pixelBold,
    fontSize: 110,
    lineHeight: 116,
    color: colors.ink,
  },
  countLight: {
    color: colors.board,
    textShadowColor: colors.night,
    textShadowOffset: { width: 6, height: 6 },
    textShadowRadius: 0,
  },
  go: {
    paddingHorizontal: 28,
    paddingVertical: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 72,
    letterSpacing: 6,
    color: colors.ink,
    backgroundColor: colors.accent,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6, colors.ink),
  },
});
