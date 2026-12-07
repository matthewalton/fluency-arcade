import type { DuelState } from "@fluency-arcade/core/game/duel";
import { feedbackBandContent } from "@fluency-arcade/core/game/feedbackBandContent";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** The panel's colour: the band's for the outcome. */
const TONES = {
  right: colors.player,
  wrong: colors.rival,
  stage: colors.accent,
} as const;

/**
 * Listening's outcome, in place of REPLAY and the fuse: the band's label,
 * the written word, so the player links sound and spelling, and its meaning
 * after a miss. Long words and meanings step down to fit the panel.
 */
export function ListeningFeedback({ state }: { state: DuelState }) {
  const t = useTranslations();
  const band = feedbackBandContent(state, t);
  const { round, outcome } = state;

  if (!band) {
    return null;
  }

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.panel, { backgroundColor: TONES[band.tone] }]}
    >
      <Text style={styles.label}>{band.label}</Text>
      <LangText
        t={round.prompt}
        numberOfLines={round.prompt.reading == null ? 2 : 3}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        style={styles.written}
      />
      {outcome?.loser !== "rival" && (
        <LangText
          t={round.reveal}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={styles.revealed}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6, colors.ink),
  },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 2,
    color: colors.ink,
  },
  written: {
    alignSelf: "stretch",
    fontSize: 40,
    lineHeight: 46,
    color: colors.ink,
    textAlign: "center",
  },
  revealed: {
    alignSelf: "stretch",
    fontSize: 22,
    lineHeight: 28,
    color: colors.ink,
    textAlign: "center",
  },
});
