import type { GauntletRun } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

/** As a Gauntlet round starts (round 38, option A): a dark band across the board with the round's number and its game's name. */
export function RoundStart({ run }: { run: GauntletRun }) {
  const t = useTranslations();
  const name = run.game ? t(`modes.${run.game}`) : "";
  const roundStart = t("gauntlet.roundStart", { n: run.round });

  useAnnounce(`${roundStart}. ${name}`);

  return (
    <View accessibilityLiveRegion="polite" style={styles.roundStart}>
      <View style={styles.band}>
        <Text style={styles.bandRound}>{roundStart}</Text>
        <Text style={styles.bandGame}>{name.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  roundStart: { flex: 1, justifyContent: "center" },
  band: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 26,
    backgroundColor: colors.screen,
  },
  bandRound: {
    fontFamily: fonts.pixel,
    fontSize: 17,
    letterSpacing: 4,
    color: colors.line,
  },
  bandGame: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 6,
    color: colors.accent,
    textAlign: "center",
  },
});
