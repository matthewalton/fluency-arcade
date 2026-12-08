import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { boardStyles } from "./boardStyles";
import { LABEL_COLOR, LabelMeter } from "./LabelMeter";
import { ProgressCharts } from "./ProgressCharts";

/**
 * PROGRESS (board Wb52Progress, narrow): one count per label in the list's
 * order, two to a row, each scrolling to its group (one with no items has
 * none), over the SOLID ITEMS and RIGHT ANSWERS charts. In the
 * account's first week, a line takes the charts' place.
 */
export function ProgressBoard({
  counts,
  weeks,
  onJump,
}: {
  /** The list's label counts. */
  counts: Record<Label, number>;
  weeks: WordbookBoards["weeks"];
  onJump: (label: Label) => void;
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
        {LABELS.map((label) => {
          const name = t(`wordbook.labels.${label}`);
          const style = [styles.count, { backgroundColor: LABEL_COLOR[label] }];
          const inner = (
            <>
              <View style={styles.countName}>
                <LabelMeter label={label} size={6} />
                <Text style={styles.countLabel}>{name}</Text>
              </View>
              <Text style={styles.countN}>{counts[label]}</Text>
            </>
          );

          // A label with no items has no group to jump to.
          return counts[label] > 0 ? (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={t("wordbook.progress.countAria", {
                n: counts[label],
                label: name.toLowerCase(),
              })}
              onPress={() => onJump(label)}
              style={({ pressed }) => [style, pressed && styles.pressed]}
            >
              {inner}
            </Pressable>
          ) : (
            <View key={label} accessible style={style}>
              {inner}
            </View>
          );
        })}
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
  // Pressed in, as a button.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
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
