import { GAUNTLET, GAUNTLET_MODES } from "@fluency-arcade/core/config/game";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { HeartRow } from "@/components/ui/HeartRow";
import { PixelButton } from "@/components/ui/PixelButton";
import { ToggleRow } from "@/components/ui/ToggleRow";
import { useSettings } from "@/features/settings/SettingsProvider";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * The Gauntlet card, first in the Single player area as on the web (round
 * 38, option A2): its name and the chosen mode's hearts, what a run is, the
 * NORMAL / ULTRA switch, then LEADERBOARD beside PLAY, edged in the player's
 * teal. No direction or difficulty: every run climbs the same ladder. The
 * leaderboards have no hub card while they cover only Gauntlet.
 */
export function GauntletCard({
  onPlay,
  onOpenLeaderboard,
}: {
  onPlay: () => void;
  onOpenLeaderboard: () => void;
}) {
  const t = useTranslations();
  const { gauntletMode, setGauntletMode } = useSettings();
  const name = t("gauntlet.name");
  const hearts = GAUNTLET.hearts[gauntletMode];

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={styles.name}>
          {name.toUpperCase()}
        </Text>
        <HeartRow
          count={hearts}
          max={hearts}
          color={colors.rival}
          label={
            hearts === 1
              ? t("gauntlet.heartAria")
              : t("gauntlet.heartsAria", { n: hearts })
          }
        />
      </View>
      <Text style={styles.description}>{t("gauntlet.description")}</Text>
      <ToggleRow
        label={t("gauntlet.modeLabel")}
        options={GAUNTLET_MODES.map((mode) => ({
          value: mode,
          label: t(`gauntlet.modes.${mode}`),
        }))}
        value={gauntletMode}
        onChange={setGauntletMode}
        onBoard
      />
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="link"
          onPress={onOpenLeaderboard}
          style={styles.leaderboard}
        >
          <Text style={styles.leaderboardText}>{t("nav.leaderboard")}</Text>
        </Pressable>
        <PixelButton
          label={t("title.play")}
          accessibilityLabel={`${t("title.play")} ${name}`}
          onPress={onPlay}
          style={styles.play}
        />
      </View>
    </View>
  );
}

/** The card's place while the pack's words and gaps load: the same frame, empty, at the card's height. */
export function GauntletCardFallback() {
  return <View style={[styles.card, styles.fallback]} />;
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 18,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.player,
    boxShadow: pixelShadow(8, colors.player),
  },
  fallback: { height: 258 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    letterSpacing: 4,
    color: colors.ink,
  },
  actions: { flexDirection: "row", gap: 16 },
  leaderboard: { justifyContent: "center", minHeight: 44, padding: 4 },
  leaderboardText: {
    fontFamily: fonts.words,
    fontSize: 16,
    color: colors.quietInk,
    textDecorationLine: "underline",
  },
  play: { flex: 1 },
  description: {
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
  },
});
