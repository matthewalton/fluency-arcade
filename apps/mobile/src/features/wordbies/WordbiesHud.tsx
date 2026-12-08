import { WORDBIES } from "@fluency-arcade/core/config/game";
import {
  waveOf,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { HeartRow } from "@/components/ui/HeartRow";
import { colors, fonts } from "@/theme/theme";

/** A score as the four digits the game shows (0110). */
const padScore = (score: number) => String(score).padStart(4, "0");

/** Top of the Wordbies board (`Wd53AApp`): your hearts, the wave and an account's best over the score, then the wave bar. */
export function WordbiesHud({ state }: { state: WordbiesState }) {
  const t = useTranslations();
  const { hearts, wave, knocked, best, score } = state;
  const size = waveOf(wave).size;

  return (
    <>
      <View style={styles.hud}>
        <Text style={styles.you}>{t("you")}</Text>
        <HeartRow
          count={hearts}
          max={WORDBIES.hearts}
          label={t("heartsAria", {
            who: t("you"),
            n: hearts,
            max: WORDBIES.hearts,
          })}
        />
        <View style={styles.scoreBox}>
          <View style={styles.waveLine}>
            <Text style={styles.wave}>{t("wordbies.wave", { n: wave })}</Text>
            {best != null && (
              <Text style={styles.best}>
                {t("best", { score: padScore(best) })}
              </Text>
            )}
          </View>
          <Text
            accessibilityLabel={`${t("score")} ${score}`}
            style={styles.score}
          >
            {padScore(score)}
          </Text>
        </View>
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t("wordbies.waveBarAria", {
          n: knocked,
          max: size,
        })}
        accessibilityValue={{ min: 0, max: size, now: knocked }}
        style={styles.bar}
      >
        {/* Index keys: the chunks are fixed while a wave is on. */}
        {Array.from({ length: size }, (_, i) => (
          <View key={i} style={[styles.chunk, i < knocked && styles.chunkOn]} />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hud: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 10,
  },
  you: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.playerInk,
  },
  scoreBox: { alignItems: "flex-end", marginLeft: "auto" },
  waveLine: { flexDirection: "row", gap: 14 },
  wave: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.ink,
  },
  // The account's best score; a guest has none.
  best: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  score: {
    fontFamily: fonts.pixelBold,
    fontSize: 32,
    lineHeight: 34,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  bar: { flexDirection: "row", gap: 4, height: 6 },
  chunk: { flex: 1, backgroundColor: colors.track },
  chunkOn: { backgroundColor: colors.accent },
});
