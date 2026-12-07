import { RACE } from "@fluency-arcade/core/config/game";
import { CLOCK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import type { RaceProgress } from "@fluency-arcade/core/features/versus/versusRace";
import { clockText } from "@fluency-arcade/core/game/minigames/typing-race/race";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, fonts } from "@/theme/theme";

/** How full a progress lane is, in percent: full at `RACE.laneWords` words finished. */
const laneFill = (finished: number) =>
  `${String(Math.min(100, Math.round((finished / RACE.laneWords) * 100)))}%` as const;

/**
 * The versus race's HUD, as the web's: YOU and your words right, the time
 * left, the rival's words right and name; under it a progress lane per seat
 * in the seat colours.
 */
export function VersusRaceHud({
  you,
  rival,
  rivalName,
  secondsLeft,
}: {
  you: RaceProgress;
  rival: RaceProgress;
  rivalName: string;
  secondsLeft: number;
}) {
  const t = useTranslations();

  return (
    <View style={styles.wrap}>
      <View style={styles.hud}>
        <View style={styles.who}>
          <Text style={[styles.name, styles.youName]}>{t("you")}</Text>
          <Text
            accessibilityLabel={t("race.wordsRightAria", {
              name: t("you"),
              n: you.right,
            })}
            style={[styles.chip, styles.youChip]}
          >
            {you.right}
          </Text>
        </View>
        <View
          accessible
          accessibilityRole="timer"
          accessibilityLabel={t("race.timeLeftAria", { n: secondsLeft })}
          style={styles.clock}
        >
          <PixelArt rows={CLOCK_ROWS} px={2} color={colors.ink} />
          <Text style={styles.value}>{clockText(secondsLeft)}</Text>
        </View>
        <View style={[styles.who, styles.rivalSide]}>
          <Text
            accessibilityLabel={t("race.wordsRightAria", {
              name: rivalName,
              n: rival.right,
            })}
            style={[styles.chip, styles.rivalChip]}
          >
            {rival.right}
          </Text>
          <Text numberOfLines={1} style={[styles.name, styles.rivalName]}>
            {rivalName}
          </Text>
        </View>
      </View>
      <RaceLanes you={you} rival={rival} rivalName={rivalName} />
    </View>
  );
}

/** A progress lane per seat in the seat colours. */
function RaceLanes({
  you,
  rival,
  rivalName,
}: {
  you: RaceProgress;
  rival: RaceProgress;
  rivalName: string;
}) {
  const t = useTranslations();

  return (
    <View
      accessible
      accessibilityLabel={t("race.lanesAria", {
        you: you.finished,
        rival: rivalName,
        theirs: rival.finished,
      })}
      style={styles.lanes}
    >
      <View style={styles.lane}>
        <View
          style={[
            styles.fill,
            styles.youFill,
            { width: laneFill(you.finished) },
          ]}
        />
      </View>
      <View style={styles.lane}>
        <View
          style={[
            styles.fill,
            styles.rivalFill,
            { width: laneFill(rival.finished) },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
  hud: { flexDirection: "row", alignItems: "center", gap: 8 },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  rivalSide: { justifyContent: "flex-end" },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 1,
  },
  youName: { color: colors.playerInk },
  rivalName: { color: colors.rivalInk },
  chip: {
    minWidth: 34,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
    color: colors.ink,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  youChip: { backgroundColor: colors.player },
  rivalChip: { backgroundColor: colors.rival },
  clock: { flexDirection: "row", alignItems: "center", gap: 6 },
  value: {
    fontFamily: fonts.pixelBold,
    fontSize: 26,
    lineHeight: 30,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  lanes: { gap: 4 },
  lane: {
    height: 8,
    borderWidth: BORDER,
    borderColor: colors.ink,
    backgroundColor: colors.board,
  },
  fill: { height: "100%" },
  youFill: { backgroundColor: colors.player },
  rivalFill: { backgroundColor: colors.rival },
});
