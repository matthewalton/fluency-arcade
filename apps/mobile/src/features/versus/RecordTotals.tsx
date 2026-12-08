import type { VersusRecord } from "@fluency-arcade/core/features/versus/versusRecord";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** The full record's totals, as the web dialog's: played, won, lost, drawn once there is a draw, the win rate once it counts, and the rating. */
export function RecordTotals({ record }: { record: VersusRecord }) {
  const t = useTranslations();
  const totals = [
    { label: t("versusRecord.played"), value: String(record.played) },
    { label: t("versusRecord.won"), value: String(record.won) },
    { label: t("versusRecord.lost"), value: String(record.lost) },
    ...(record.drawn > 0
      ? [{ label: t("versusRecord.drawn"), value: String(record.drawn) }]
      : []),
    ...(record.winRate == null
      ? []
      : [
          {
            label: t("versusRecord.winRate"),
            value: t("versusRecord.percent", { n: record.winRate }),
          },
        ]),
    { label: t("versusRecord.rating"), value: String(record.rating) },
  ];

  return (
    <View style={styles.totals}>
      {totals.map((total) => (
        <View key={total.label} style={styles.total}>
          <Text style={styles.totalLabel}>{total.label}</Text>
          <Text style={styles.totalValue}>{total.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginRight: 4 },
  // Two to a row, as the web's phone grid.
  total: {
    flexBasis: "45%",
    flexGrow: 1,
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  totalLabel: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
  totalValue: { fontFamily: fonts.pixelBold, fontSize: 30, color: colors.ink },
});
