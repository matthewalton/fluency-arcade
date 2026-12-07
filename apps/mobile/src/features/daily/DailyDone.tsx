import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts } from "@/theme/theme";

import { type DailyLoad, DailyResult } from "./DailyResult";
import { DailyReview } from "./DailyReview";

/**
 * A daily challenge's end, DAILY DONE (design canvas round 46, option B,
 * board R46BPhone, as the web app builds it): on the white board under the
 * light rule, the title with the count and the streak under it, BACK at the
 * right of the same row (under it where the row is too narrow), then TO
 * REVIEW. No answer strip and no Stik coach row.
 */
export function DailyDone({
  state,
  load,
  onBack,
}: {
  state: DuelState;
  /** Undefined while the run is being sent; its `status` is null offline. */
  load: DailyLoad | undefined;
  onBack: () => void;
}) {
  const t = useTranslations();
  const misses = missesOf(state.rounds);
  const right = state.rounds.length - misses.length;

  useAnnounce(
    `${t("daily.done")}. ${t("daily.rightAria", { n: right, total: state.rounds.length })}`,
  );

  return (
    <ScrollView
      accessibilityLiveRegion="polite"
      style={styles.rule}
      contentContainerStyle={styles.panel}
    >
      <View style={styles.header}>
        <View style={styles.result}>
          <Text accessibilityRole="header" style={styles.title}>
            {t("daily.done")}
          </Text>
          <DailyResult state={state} load={load} />
        </View>
        <PixelButton
          variant="quiet"
          label={`< ${t("nav.back")}`}
          accessibilityLabel={t("menuAria")}
          onPress={onBack}
          style={styles.back}
          labelStyle={styles.backLabel}
        />
      </View>
      {misses.length > 0 && <DailyReview misses={misses} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rule: { borderTopWidth: BORDER, borderColor: colors.strip },
  panel: { gap: 20, paddingHorizontal: 16, paddingVertical: 18 },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  result: { gap: 10 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    lineHeight: 30,
    letterSpacing: 3,
    color: colors.ink,
  },
  // Outlined in ink on the white board.
  back: { minHeight: 48, borderColor: colors.ink },
  backLabel: { color: colors.ink },
});
