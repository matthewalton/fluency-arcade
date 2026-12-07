import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { langText } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import { ReviewList } from "./ReviewList";

/**
 * A guest's game over, in the board's place: the score, the pack's game-over
 * phrase and START AGAIN, then every round lost as one list to review.
 * Nothing is kept: a guest has no best score.
 */
export function GameOverPanel({
  state,
  pack,
  onStart,
}: {
  state: DuelState;
  pack: PackShell;
  onStart: () => void;
}) {
  const t = useTranslations();
  const misses = missesOf(state.rounds);
  const phrase = pack.feedback.gameOver;

  useAnnounce(`${t("gameOver")}. ${t("finalScore", { score: state.score })}`);

  return (
    <ScrollView
      accessibilityLiveRegion="polite"
      contentContainerStyle={styles.panel}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("gameOver")}
        </Text>
        <Text style={styles.score}>
          {t("finalScore", { score: state.score })}
        </Text>
        {phrase != null && (
          <LangText
            t={langText(pack.meta.target, phrase)}
            style={styles.phrase}
          />
        )}
        <PixelButton
          label={t("gauntlet.startAgain")}
          onPress={onStart}
          style={styles.start}
        />
      </View>
      {misses.length > 0 && <ReviewList misses={misses} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 22, paddingHorizontal: 20, paddingTop: 26, paddingBottom: 20 },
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
  phrase: { fontSize: 18, color: colors.muted, textAlign: "center" },
  // Not full-width: the button is as wide as its words need.
  start: { alignSelf: "center", minHeight: 52, marginTop: 10 },
});
