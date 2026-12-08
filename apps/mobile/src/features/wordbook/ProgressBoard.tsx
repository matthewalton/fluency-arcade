import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { boardStyles } from "./boardStyles";
import { LABEL_COLOR, LabelMeter } from "./LabelMeter";
import { ProgressCharts } from "./ProgressCharts";

/**
 * PROGRESS (board Wb52Progress, narrow): one count per label in the list's
 * order, two to a row, over the SOLID ITEMS and RIGHT ANSWERS charts. In the
 * account's first week, a line takes the charts' place.
 */
export function ProgressBoard({
  counts,
  weeks,
}: {
  /** The list's label counts. */
  counts: Record<Label, number>;
  weeks: WordbookBoards["weeks"];
}) {
  const t = useTranslations();
  const firstWeek = weeks.length <= 1;

  return (
    <View style={boardStyles.board}>
      <View style={boardStyles.head}>
        <Text accessibilityRole="header" style={boardStyles.title}>
          {t("wordbook.progress.title")}
        </Text>
        <Text style={boardStyles.since}>
          {firstWeek
            ? t("wordbook.progress.firstWeek")
            : t("wordbook.progress.weeks", { n: weeks.length })}
        </Text>
      </View>
      <View style={styles.counts}>
        {LABELS.map((label) => (
          <View
            key={label}
            accessible
            style={[styles.count, { backgroundColor: LABEL_COLOR[label] }]}
          >
            <View style={styles.countName}>
              <LabelMeter label={label} size={6} />
              <Text style={styles.countLabel}>
                {t(`wordbook.labels.${label}`)}
              </Text>
            </View>
            <Text style={styles.countN}>{counts[label]}</Text>
          </View>
        ))}
      </View>
      {firstWeek ? (
        <Text style={[boardStyles.text, styles.muted]}>
          {t("wordbook.progress.firstWeekBody")}
        </Text>
      ) : (
        <ProgressCharts weeks={weeks} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  counts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  // Two to a row: half the row less half the gap.
  count: {
    width: "48.5%",
    flexGrow: 1,
    gap: 6,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  countName: { flexDirection: "row", alignItems: "center", gap: 6 },
  countLabel: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.ink,
  },
  countN: {
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    lineHeight: 24,
    color: colors.ink,
  },
  muted: { color: colors.softInk },
});
