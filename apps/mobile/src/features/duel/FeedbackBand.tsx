import type { DuelState } from "@fluency-arcade/core/game/duel";
import { feedbackBandContent } from "@fluency-arcade/core/game/feedbackBandContent";
import { langText } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts } from "@/theme/theme";

const TONE = {
  right: colors.player,
  wrong: colors.rival,
  stage: colors.accent,
} as const;

/**
 * The band over the bottom of the prompt after an outcome: one pixel label
 * and one target- or base-language word (the round's answer, or one of the
 * pack's feedback words). Nothing shows while playing; which band shows is
 * core's `feedbackBandContent`.
 */
export function FeedbackBand({
  state,
  pack,
}: {
  state: DuelState;
  pack: PackShell;
}) {
  const t = useTranslations();
  const band = feedbackBandContent(state, t);
  const word =
    band?.word === "reveal"
      ? state.round.reveal
      : band?.word &&
        langText(
          pack.meta.target,
          pack.feedback[band.word] ?? pack.feedback.correct,
        );

  useAnnounce(
    band ? [band.label, word?.text].filter(Boolean).join(" ") : undefined,
  );

  if (!band) {
    return null;
  }

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      style={[styles.band, { backgroundColor: TONE[band.tone] }]}
    >
      <Text style={styles.label}>{band.label}</Text>
      {word && (
        <LangText
          t={{ ...word, reading: undefined }}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.word}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    columnGap: 14,
    rowGap: 2,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.ink,
  },
  word: { flexShrink: 1, fontSize: 26, color: colors.ink },
});
