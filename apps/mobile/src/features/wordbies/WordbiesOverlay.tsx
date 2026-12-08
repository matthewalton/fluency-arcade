import {
  waveOf,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { Countdown } from "@/features/duel/Countdown";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts } from "@/theme/theme";

/** Over the scene: START on the ready screen, then 3 · 2 · 1 · GO!, and the WAVE band as each wave after the first sets off (`Wd53AApp`). */
export function WordbiesOverlay({
  state,
  onStart,
}: {
  state: WordbiesState;
  onStart: () => void;
}) {
  const t = useTranslations();
  const { phase, count, bandUntil } = state;

  return (
    <View
      pointerEvents={phase === "idle" ? "box-none" : "none"}
      style={styles.overlay}
    >
      {phase === "idle" && (
        <PixelButton
          label={t("start")}
          onPress={onStart}
          style={styles.start}
          labelStyle={styles.startLabel}
        />
      )}
      {phase === "countdown" && <Countdown count={count} light />}
      {bandUntil !== null && <WaveBand wave={state.wave} />}
    </View>
  );
}

/** WAVE n and how many it sends, across the scene. */
function WaveBand({ wave }: { wave: number }) {
  const t = useTranslations();
  const title = t("wordbies.wave", { n: wave });
  const line = t("wordbies.waveLine", { n: waveOf(wave).size });

  useAnnounce(`${title}. ${line}`);

  return (
    <View accessibilityLiveRegion="assertive" style={styles.band}>
      <Text style={styles.bandTitle}>{title}</Text>
      <Text style={styles.bandLine}>{line}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  start: { minWidth: 180, minHeight: 60 },
  startLabel: { fontSize: 28, letterSpacing: 3 },
  band: {
    position: "absolute",
    top: "38%",
    right: 0,
    left: 0,
    alignItems: "center",
    gap: 5,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: colors.screen,
    borderTopWidth: BORDER,
    borderBottomWidth: BORDER,
    borderColor: colors.accent,
  },
  bandTitle: {
    fontFamily: fonts.pixelBold,
    fontSize: 32,
    lineHeight: 34,
    letterSpacing: 5,
    color: colors.accent,
  },
  bandLine: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.line,
  },
});
