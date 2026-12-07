import {
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { raceMisses } from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import { RaceReview } from "./RaceReview";

/**
 * A guest's game over, in the board's place: TIME'S UP with the WPM,
 * accuracy and words typed, START AGAIN, then the mistyped words to review.
 * Nothing is kept: a guest has no best.
 */
export function RaceGameOver({
  state,
  pack,
  onStart,
}: {
  state: RaceState;
  pack: LanguagePack;
  onStart: () => void;
}) {
  const t = useTranslations();
  const { wpm, accuracy, finished } = raceScore(state);
  const misses = raceMisses(state);
  const result = t("race.result", { wpm, accuracy });

  useAnnounce(`${t("race.timesUp")}. ${result}`);

  return (
    <ScrollView
      accessibilityLiveRegion="polite"
      contentContainerStyle={styles.panel}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("race.timesUp")}
        </Text>
        <Text style={styles.score}>{result}</Text>
        <Text style={styles.words}>
          {finished === 1
            ? t("race.oneWord")
            : t("race.words", { n: finished })}
        </Text>
        <PixelButton
          label={t("gauntlet.startAgain")}
          onPress={onStart}
          style={styles.start}
        />
      </View>
      {misses.length > 0 && <RaceReview misses={misses} pack={pack} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 22, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 },
  // Centred, as the web's game over is on a phone; the review list under it stays left-aligned.
  header: { alignItems: "center", gap: 6 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 3,
    color: colors.ink,
    textAlign: "center",
  },
  score: { fontFamily: fonts.pixel, fontSize: 20, color: colors.ink },
  words: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.muted,
  },
  // Not full-width: the button is as wide as its words need.
  start: { alignSelf: "center", minHeight: 52, marginTop: 10 },
});
