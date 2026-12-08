import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { colors, fonts } from "@/theme/theme";

import { Countdown } from "./Countdown";
import { FeedbackBand } from "./FeedbackBand";
import { FuseBar } from "./FuseBar";

/**
 * The middle of the board: START on the ready screen, then the countdown,
 * then the prompt, its fuse and the feedback band over it (versus: its own
 * `band` in its place).
 */
export function PromptBoard({
  state,
  pack,
  fuseLit,
  onStart,
  band,
}: {
  state: DuelState;
  pack: PackShell;
  fuseLit: number;
  onStart: () => void;
  band?: ReactNode;
}) {
  const t = useTranslations();
  const { phase, count } = state;
  const fuseActive = phase === "playing" || phase === "resolving";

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
      {phase === "countdown" && <Countdown count={count} />}
      {fuseActive && (
        <>
          <RoundPrompt state={state} />
          <FuseBar lit={fuseLit} />
        </>
      )}
      {band === undefined ? <FeedbackBand state={state} pack={pack} /> : band}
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
