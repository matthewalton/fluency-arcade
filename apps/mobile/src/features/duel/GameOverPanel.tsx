import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { GameOverCoach } from "@/features/coach/GameOverCoach";
import { coachRounds } from "@/features/duel/accountSaves";
import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import { ReviewList } from "./ReviewList";
import { ScoreRow } from "./ScoreRow";

/**
 * Game over, in the board's place: the score (with NEW BEST for an account
 * that beat its best), the pack's game-over phrase, START AGAIN and any link under it, Stik's
 * tip, then every round lost as one list to review. A guest has no best
 * score, and Stik asks them to sign in.
 */
export function GameOverPanel({
  state,
  pack,
  signedIn,
  onStart,
  onOpenSignIn,
  result,
  link,
  kept = true,
}: {
  state: DuelState;
  pack: LanguagePack;
  signedIn: boolean;
  onStart: () => void;
  onOpenSignIn: () => void;
  /** A Gauntlet run's result in place of the score: the rounds survived, and its mode as a tag beside them. */
  result?: { score: string; tag: string };
  /** A plain link under START AGAIN: a Gauntlet run's LEADERBOARD. */
  link?: { label: string; onPress: () => void };
  /** Whether the game reaches the account's word history (a Gauntlet run's rounds don't yet): Stik's tip then never says it was saved. */
  kept?: boolean;
}) {
  const t = useTranslations();
  const misses = missesOf(state.rounds);
  const phrase = pack.feedback.gameOver;

  const score = result?.score ?? t("finalScore", { score: state.score });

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
        <ScoreRow score={score} tag={result?.tag} newBest={state.newBest} />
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
        {link && (
          <Pressable
            accessibilityRole="link"
            onPress={link.onPress}
            style={styles.link}
          >
            <Text style={styles.linkText}>{link.label}</Text>
          </Pressable>
        )}
      </View>
      <GameOverCoach
        game={{
          startedAt: state.startedAt,
          rounds: coachRounds(state),
          newBest: state.newBest,
        }}
        pack={pack}
        signedIn={signedIn}
        kept={kept}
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
  phrase: { fontSize: 18, color: colors.muted, textAlign: "center" },
  // Not full-width: the button is as wide as its words need.
  start: { alignSelf: "center", minHeight: 52, marginTop: 10 },
  // A plain secondary link under START AGAIN, tall enough to tap.
  link: { justifyContent: "center", minHeight: 44, paddingHorizontal: 8 },
  linkText: {
    fontFamily: fonts.words,
    fontSize: 17,
    color: colors.ink,
    textDecorationLine: "underline",
  },
});
