import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { FeedbackBand } from "./FeedbackBand";
import { FuseBar } from "./FuseBar";

/**
 * The middle of the board: START on the ready screen, then the countdown,
 * then the prompt, its fuse and the feedback band over it.
 */
export function PromptBoard({
  state,
  pack,
  fuseLit,
  onStart,
}: {
  state: DuelState;
  pack: PackShell;
  fuseLit: number;
  onStart: () => void;
}) {
  const t = useTranslations();
  const { phase, count } = state;
  const fuseActive = phase === "playing" || phase === "resolving";
  const counting =
    phase === "countdown"
      ? count > 0
        ? String(count)
        : t("countdownGo")
      : undefined;

  useAnnounce(counting);

  return (
    <View style={styles.area}>
      {phase === "idle" && (
        <PixelButton
          label={t("start")}
          onPress={onStart}
          style={styles.start}
          labelStyle={styles.startLabel}
        />
      )}
      {phase === "countdown" && (
        <Text
          accessibilityLiveRegion="assertive"
          style={count > 0 ? styles.count : styles.go}
        >
          {counting}
        </Text>
      )}
      {fuseActive && (
        <>
          <RoundPrompt state={state} />
          <FuseBar lit={fuseLit} />
        </>
      )}
      <FeedbackBand state={state} pack={pack} />
    </View>
  );
}

/** The round's prompt, coloured by whose heart broke, with its gap and its translation. */
function RoundPrompt({ state }: { state: DuelState }) {
  const { round, outcome } = state;
  const hit = outcome?.loser === "rival";
  const lost = outcome?.loser === "you";
  const tone = hit ? styles.hit : lost ? styles.miss : null;

  return (
    <>
      {round.gap ? (
        <Text
          accessibilityLanguage={round.prompt.lang}
          numberOfLines={3}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[
            styles.prompt,
            styles.sentence,
            { writingDirection: round.prompt.dir },
            tone,
          ]}
        >
          {round.gap.before}
          {/* A gap fills with the answer when the player gets it. */}
          <Text style={[styles.blank, hit && styles.hit]}>
            {hit ? round.reveal.text : " ".repeat(6)}
          </Text>
          {round.gap.after}
        </Text>
      ) : (
        <LangText
          t={round.prompt}
          numberOfLines={round.prompt.reading == null ? 2 : 3}
          adjustsFontSizeToFit
          minimumFontScale={0.4}
          style={[styles.prompt, tone]}
        />
      )}
      {round.translation && (
        <LangText t={round.translation} style={styles.translation} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 150,
    paddingHorizontal: 16,
    paddingTop: 8,
    // Room for the feedback band.
    paddingBottom: 60,
    overflow: "hidden",
  },
  start: { minWidth: 180, minHeight: 60 },
  startLabel: { fontSize: 28, letterSpacing: 3 },
  count: {
    fontFamily: fonts.pixelBold,
    fontSize: 110,
    lineHeight: 116,
    color: colors.ink,
  },
  go: {
    paddingHorizontal: 28,
    paddingVertical: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 72,
    letterSpacing: 6,
    color: colors.ink,
    backgroundColor: colors.accent,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6, colors.ink),
  },
  prompt: {
    alignSelf: "stretch",
    fontSize: 40,
    color: colors.ink,
    textAlign: "center",
  },
  sentence: { fontFamily: fonts.words, fontSize: 30, lineHeight: 38 },
  hit: { color: colors.playerInk },
  miss: { color: colors.rivalInk },
  blank: { textDecorationLine: "underline" },
  translation: { fontSize: 16, color: colors.muted, textAlign: "center" },
});
