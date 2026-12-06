import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

/** The fuse under the prompt. It burns in from both ends toward the middle. */
export function FuseBar({ lit }: { lit: number }) {
  const t = useTranslations();
  const mid = (FUSE_SEGMENTS - 1) / 2;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("timeLeftAria")}
      accessibilityValue={{ min: 0, max: FUSE_SEGMENTS, now: lit }}
      style={styles.fuse}
    >
      {/* Index keys: the segments are fixed while shown. */}
      {Array.from({ length: FUSE_SEGMENTS }, (_, i) => (
        <View
          key={i}
          style={[styles.segment, Math.abs(i - mid) < lit / 2 && styles.on]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fuse: {
    flexDirection: "row",
    gap: 3,
    width: "80%",
    height: 10,
    marginTop: 6,
  },
  segment: { flex: 1, backgroundColor: colors.track },
  on: { backgroundColor: colors.accent },
});
