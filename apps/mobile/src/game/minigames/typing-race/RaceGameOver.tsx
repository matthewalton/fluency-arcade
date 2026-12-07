import {
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import {
  raceMisses,
  raceRounds,
} from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { GameOverCoach } from "@/features/coach/GameOverCoach";
import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import { RaceReview } from "./RaceReview";

/**
 * A run's game over, in the board's place: TIME'S UP with the WPM and
 * accuracy (with NEW BEST for an account that beat its best), the words
 * typed and the account's best, START AGAIN, Stik's tip, then the mistyped
 * words to review. A guest has no best, and Stik asks them to sign in.
 */
export function RaceGameOver({
  state,
  pack,
  signedIn,
  onStart,
  onOpenSignIn,
}: {
  state: RaceState;
  pack: LanguagePack;
  signedIn: boolean;
  onStart: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const { wpm, accuracy, finished } = raceScore(state);
  const misses = raceMisses(state);
  const result = t("race.result", { wpm, accuracy });

  useAnnounce(
    `${t("race.timesUp")}. ${result}${state.newBest ? `. ${t("newBest")}` : ""}`,
  );

  return (
    <ScrollView
      accessibilityLiveRegion="polite"
      contentContainerStyle={styles.panel}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("race.timesUp")}
        </Text>
        <View style={styles.scoreRow}>
          <Text style={styles.score}>{result}</Text>
          {state.newBest && <Text style={styles.newBest}>{t("newBest")}</Text>}
        </View>
        <Text style={styles.words}>
          {finished === 1
            ? t("race.oneWord")
            : t("race.words", { n: finished })}
          {state.best != null &&
            !state.newBest &&
            ` · ${t("race.best", { n: state.best })}`}
        </Text>
        <PixelButton
          label={t("gauntlet.startAgain")}
          onPress={onStart}
          style={styles.start}
        />
      </View>
      <GameOverCoach
        game={{
          startedAt: state.startedAt,
          rounds: raceRounds(state),
          newBest: state.newBest,
        }}
        pack={pack}
        signedIn={signedIn}
        onOpenSignIn={onOpenSignIn}
      />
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
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  score: { fontFamily: fonts.pixel, fontSize: 20, color: colors.ink },
  newBest: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.ink,
    backgroundColor: colors.accent,
  },
  words: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.muted,
  },
  // Not full-width: the button is as wide as its words need.
  start: { alignSelf: "center", minHeight: 52, marginTop: 10 },
});
