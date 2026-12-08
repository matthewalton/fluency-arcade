import { RULES } from "@fluency-arcade/core/config/game";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { HeartRow } from "@/components/ui/HeartRow";
import { DailyProgress } from "@/features/daily/DailySquares";
import { colors, fonts } from "@/theme/theme";

/** A score as the four digits the game shows (0110). */
const padScore = (score: number) => String(score).padStart(4, "0");

/** Top of the board: your hearts, the score, and stage progress underneath (a daily challenge's squares instead). */
export function Hud({ state }: { state: DuelState }) {
  const t = useTranslations();
  const { hearts, maxHearts, outcome, phase, score } = state;
  const daily = state.dailyTotal != null;
  // The points just scored, shown beside the score while the outcome holds.
  const scored =
    phase === "resolving" && outcome?.reason === "correct"
      ? outcome.points + (outcome.stageCleared ? RULES.stageBonus : 0)
      : null;

  return (
    <>
      <View style={styles.hud}>
        {/* A daily challenge has no hearts of yours (round 45, option A). */}
        {!daily && (
          <>
            <Text style={styles.you}>{t("you")}</Text>
            <HeartRow
              count={hearts.you}
              max={maxHearts}
              label={t("heartsAria", {
                who: t("you"),
                n: hearts.you,
                max: maxHearts,
              })}
            />
          </>
        )}
        <View style={styles.scoreBox}>
          {daily && <Text style={styles.best}>{t("daily.tag")}</Text>}
          {state.practice && (
            <Text style={styles.best}>{t("practice.tag")}</Text>
          )}
          {state.best != null && (
            <Text style={styles.best}>
              {t("best", { score: padScore(state.best) })}
            </Text>
          )}
          <View style={styles.scoreRow}>
            {scored != null && (
              <Text style={styles.points}>
                {t("pointsLabel", { points: scored })}
              </Text>
            )}
            <Text
              accessibilityLabel={`${t("score")} ${score}`}
              style={styles.score}
            >
              {padScore(score)}
            </Text>
          </View>
        </View>
      </View>
      {daily ? (
        <DailyProgress state={state} />
      ) : (
        <StageProgress state={state} />
      )}
    </>
  );
}

/** Right answers so far this stage: each is one of the CPU rival's hearts (ADR 0005). */
function StageProgress({ state }: { state: DuelState }) {
  const t = useTranslations();
  const { hearts, maxHearts, stage } = state;
  const done = maxHearts - hearts.rival;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("stageProgressAria", {
        stage,
        n: done,
        max: maxHearts,
      })}
      accessibilityValue={{ min: 0, max: maxHearts, now: done }}
      style={styles.stage}
    >
      {/* Index keys: the chunks are fixed while shown. */}
      {Array.from({ length: maxHearts }, (_, i) => (
        <View key={i} style={[styles.chunk, i < done && styles.chunkOn]} />
      ))}
    </View>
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
  // The account's best score, over the score; a guest has none.
  best: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  points: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    color: colors.ink,
    backgroundColor: colors.player,
  },
  score: {
    fontFamily: fonts.pixelBold,
    fontSize: 32,
    lineHeight: 34,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  stage: { flexDirection: "row", gap: 4, height: 6 },
  chunk: { flex: 1, backgroundColor: colors.track },
  chunkOn: { backgroundColor: colors.accent },
});
