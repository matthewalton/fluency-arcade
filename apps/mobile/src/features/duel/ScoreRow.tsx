import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

/** Game over's score, with NEW BEST beside it for an account that beat its best. */
export function ScoreRow({
  score,
  newBest,
}: {
  score: string;
  newBest: boolean;
}) {
  const t = useTranslations();

  return (
    <View style={styles.row}>
      <Text style={styles.score}>{score}</Text>
      {newBest && <Text style={styles.newBest}>{t("newBest")}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  score: { fontFamily: fonts.pixel, fontSize: 20, color: colors.ink },
  newBest: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.ink,
    backgroundColor: colors.accent,
  },
});
