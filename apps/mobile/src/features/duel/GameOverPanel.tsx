import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { GameOverCoach } from "@/features/coach/GameOverCoach";
import { coachRounds } from "@/features/duel/accountSaves";
import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import { ReviewList } from "./ReviewList";

/**
 * Game over, in the board's place: the score (with NEW BEST for an account
 * that beat its best), the pack's game-over phrase and START AGAIN, Stik's
 * tip, then every round lost as one list to review. A guest has no best
 * score, and Stik asks them to sign in.
 */
export function GameOverPanel({
  state,
  pack,
  signedIn,
  onStart,
  onOpenSignIn,
}: {
  state: DuelState;
  pack: LanguagePack;
  signedIn: boolean;
  onStart: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const misses = missesOf(state.rounds);
  const phrase = pack.feedback.gameOver;

  const score = t("finalScore", { score: state.score });

  useAnnounce(
    `${t("gameOver")}. ${score}${state.newBest ? `. ${t("newBest")}` : ""}`,
  );

  return (
    <ScrollView
      accessibilityLiveRegion="polite"
      contentContainerStyle={styles.panel}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("gameOver")}
        </Text>
        <View style={styles.scoreRow}>
          <Text style={styles.score}>{score}</Text>
          {state.newBest && <Text style={styles.newBest}>{t("newBest")}</Text>}
        </View>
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
      <GameOverCoach
        game={{
          startedAt: state.startedAt,
          rounds: coachRounds(state),
          newBest: state.newBest,
        }}
        pack={pack}
        signedIn={signedIn}
        onOpenSignIn={onOpenSignIn}
      />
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
  phrase: { fontSize: 18, color: colors.muted, textAlign: "center" },
  // Not full-width: the button is as wide as its words need.
  start: { alignSelf: "center", minHeight: 52, marginTop: 10 },
});
