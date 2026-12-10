import {
  type Period,
  PERIODS,
} from "@fluency-arcade/core/features/leaderboard/leaderboard";
import {
  msUntilNextWeek,
  weekLeft,
} from "@fluency-arcade/core/features/leaderboard/week";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { BORDER, colors, fonts } from "@/theme/theme";

import { weekLeftLabel } from "./labels";

/** THIS WEEK and ALL TIME as two tabs across the board's top; THIS WEEK carries its countdown to the Monday reset. */
export function PeriodTabs({
  value,
  onChange,
  now,
}: {
  value: Period;
  onChange: (period: Period) => void;
  /** The server's clock (ms). */
  now: number;
}) {
  const t = useTranslations();
  const msLeft = msUntilNextWeek(new Date(now));
  const left = weekLeft(msLeft);
  const weekLeftText =
    "days" in left
      ? t("leaderboard.days", { d: left.days, h: left.hours })
      : "hours" in left
        ? t("leaderboard.hours", { h: left.hours })
        : t("leaderboard.minutes", { m: left.minutes });

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t("leaderboard.periodLabel")}
      style={styles.tabs}
    >
      {PERIODS.map((p, i) => (
        <Pressable
          key={p}
          accessibilityRole="tab"
          // THIS WEEK's countdown is hidden below; its label says it in words.
          accessibilityLabel={
            p === "week"
              ? `${t("leaderboard.periods.week")}, ${weekLeftLabel(msLeft, t)}`
              : undefined
          }
          accessibilityState={{ selected: p === value }}
          onPress={() => onChange(p)}
          style={[
            styles.tab,
            i > 0 && styles.tabNext,
            p === value && styles.tabOn,
          ]}
        >
          <Text style={styles.tabText}>{t(`leaderboard.periods.${p}`)}</Text>
          {p === "week" && (
            <Text
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={styles.tabReset}
            >
              {weekLeftText}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.track,
    borderBottomWidth: BORDER,
    borderColor: colors.ink,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
  },
  tabNext: { borderLeftWidth: BORDER, borderColor: colors.ink },
  tabOn: { backgroundColor: colors.board },
  tabText: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.ink,
  },
  tabReset: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.softInk,
  },
});
