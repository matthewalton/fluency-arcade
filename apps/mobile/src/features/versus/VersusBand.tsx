import type { VersusBandView } from "@fluency-arcade/core/features/versus/versusBand";
import { LOCKOUT_PIPS } from "@fluency-arcade/core/features/versus/versusPairsView";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { langText } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts } from "@/theme/theme";

const TONE: Record<VersusBandView["tone"], string> = {
  right: colors.player,
  wrong: colors.rival,
  none: colors.accent,
  out: colors.line,
};

/**
 * The versus band over the bottom of the prompt (or a play area's strip):
 * who got it first, or that nobody did, or that you're out of this round,
 * with the pack's cheer or the round's answer. Which band shows is core's
 * `versusBand`.
 */
export function VersusBand({
  state,
  pack,
  band,
}: {
  state: DuelState;
  pack: PackShell;
  band: VersusBandView;
}) {
  const t = useTranslations();
  const word =
    band.word === "cheer"
      ? langText(pack.meta.target, pack.feedback.correct)
      : band.word === "reveal"
        ? state.round.reveal
        : null;

  useAnnounce([band.label, word?.text].filter(Boolean).join(" "));

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      style={[styles.band, { backgroundColor: TONE[band.tone] }]}
    >
      <Text style={styles.label}>{band.label}</Text>
      {band.pips != null && (
        <View
          accessible
          accessibilityLabel={t("versus.lockoutAria")}
          style={styles.pips}
        >
          {/* Index keys: the pips are fixed while shown. */}
          {Array.from({ length: LOCKOUT_PIPS }, (_, i) => (
            <View
              key={i}
              style={[styles.pip, i < (band.pips ?? 0) && styles.pipLit]}
            />
          ))}
        </View>
      )}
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
    fontSize: 16,
    letterSpacing: 2,
    color: colors.ink,
  },
  word: { flexShrink: 1, fontSize: 24, color: colors.ink },
  pips: { flexDirection: "row", gap: 6 },
  pip: { width: 12, height: 12, borderWidth: 2, borderColor: colors.ink },
  pipLit: { backgroundColor: colors.ink },
});
