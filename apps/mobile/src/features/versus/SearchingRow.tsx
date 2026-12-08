import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useBlink } from "@/lib/useBlink";
import { colors, fonts } from "@/theme/theme";

/**
 * An open room's waiting line, in place of the room code, as the web's:
 * FINDING AN OPPONENT with a blinking ellipsis, and CANCEL, which leaves the
 * room for the Versus page.
 */
export function SearchingRow({ onCancel }: { onCancel: () => void }) {
  const t = useTranslations();
  const dotsOn = useBlink(true);

  return (
    <View style={styles.row}>
      <Text accessibilityRole="alert" style={styles.finding}>
        {t("versus.finding")}
        <Text style={!dotsOn && styles.hidden}>{t("versus.findingDots")}</Text>
      </Text>
      <PixelButton
        variant="quiet"
        label={t("versus.cancel")}
        onPress={onCancel}
        style={styles.cancel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: "center", gap: 14 },
  finding: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 3,
    color: colors.accent,
  },
  hidden: { opacity: 0 },
  cancel: { minHeight: 50, paddingHorizontal: 24 },
});
