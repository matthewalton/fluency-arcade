import { CLOCK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import {
  clockText,
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

/** The run's HUD: time left, WPM and accuracy. An account's best shows at game over. */
export function RaceHud({
  state,
  secondsLeft,
}: {
  state: RaceState;
  secondsLeft: number;
}) {
  const t = useTranslations();
  const { wpm, accuracy } = raceScore(state);

  return (
    <View style={styles.hud}>
      <View
        accessible
        accessibilityRole="timer"
        accessibilityLabel={t("race.timeLeftAria", { n: secondsLeft })}
        style={styles.stat}
      >
        <PixelArt rows={CLOCK_ROWS} px={2} color={colors.ink} />
        <Text style={styles.value}>{clockText(secondsLeft)}</Text>
      </View>
      <View
        accessible
        accessibilityLabel={t("race.wpmAria", { n: wpm })}
        style={styles.stat}
      >
        <Text style={styles.value}>{wpm}</Text>
        <Text style={styles.unit}>{t("race.wpm")}</Text>
      </View>
      <Text
        accessibilityLabel={t("race.accuracyAria", { n: accuracy })}
        style={[styles.value, styles.accuracy]}
      >
        {t("race.accuracy", { n: accuracy })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hud: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 10,
  },
  stat: { flexDirection: "row", alignItems: "center", gap: 8 },
  value: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    lineHeight: 34,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  unit: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  // As wide as 100%, so the row doesn't move as the accuracy changes.
  accuracy: { minWidth: 76, textAlign: "right" },
});
