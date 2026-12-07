import { ladderAt } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { HeartRow } from "@/components/ui/HeartRow";
import { colors, fonts } from "@/theme/theme";

/**
 * Top of a Gauntlet run's board, as on the web (round 38, option A): your
 * hearts and the ROUND, and under them the ladder toward the next
 * difficulty. A guest has no best run to show.
 */
export function GauntletHud({ state }: { state: DuelState }) {
  const t = useTranslations();
  const { hearts, maxHearts, phase } = state;
  const round = state.gauntlet?.round ?? 0;
  const { step, fill } = ladderAt(round, phase);

  return (
    <>
      <View style={styles.hud}>
        <Text style={styles.you}>{t("you")}</Text>
        <HeartRow
          count={hearts.you}
          max={maxHearts}
          label={t("heartsAria", {
            who: t("you"),
            n: hearts.you,
            max: maxHearts,
          })}
        />
        <View
          accessible
          accessibilityLabel={t("gauntlet.roundAria", { n: round })}
          style={styles.roundRow}
        >
          <Text style={styles.roundLabel}>{t("gauntlet.round")}</Text>
          <Text style={styles.round}>{String(round).padStart(2, "0")}</Text>
        </View>
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("gauntlet.ladderAria", {
          name: t(`difficulty.names.${step}`),
        })}
        style={styles.ladder}
      >
        {/* Index keys: the ladder's three steps are fixed. */}
        {fill.map((share, i) => (
          <View key={i} style={styles.step}>
            <View style={[styles.stepFill, { width: `${share * 100}%` }]} />
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hud: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 10,
  },
  you: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.playerInk,
  },
  roundRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
    marginLeft: "auto",
  },
  roundLabel: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.muted,
  },
  round: {
    fontFamily: fonts.pixelBold,
    fontSize: 32,
    lineHeight: 34,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  // The ladder: Easy, Normal, Difficult, each filling gold as rounds finish.
  ladder: { flexDirection: "row", gap: 4, height: 6 },
  step: { flex: 1, backgroundColor: colors.track },
  stepFill: { height: "100%", backgroundColor: colors.accent },
});
