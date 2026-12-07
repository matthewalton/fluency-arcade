import { StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** 3, 2, 1, GO in the board's middle, as every game counts down. */
export function Countdown({ count }: { count: number }) {
  const t = useTranslations();
  const counting = count > 0 ? String(count) : t("countdownGo");

  useAnnounce(counting);

  return (
    <Text
      accessibilityLiveRegion="assertive"
      style={count > 0 ? styles.count : styles.go}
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
