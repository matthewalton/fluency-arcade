import {
  type DailySquare,
  dailySquares,
} from "@fluency-arcade/core/features/daily/daily";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

const SQUARE_COLOR: Record<DailySquare, string> = {
  right: colors.player,
  missed: colors.rival,
  now: colors.accent,
  toCome: colors.track,
};

/** The daily challenge's progress towards its last item, in the stage bar's place: one square per item (round 45, option A). */
export function DailyProgress({ state }: { state: DuelState }) {
  const t = useTranslations();
  const squares = dailySquares(state);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("daily.askedAria", {
        n: state.rounds.length,
        total: squares.length,
      })}
      style={styles.squares}
    >
      {/* Index keys: the list is fixed while shown, one square per item of the day's set. */}
      {squares.map((square, i) => (
        <View
          key={i}
          style={[styles.square, { backgroundColor: SQUARE_COLOR[square] }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  squares: { flexDirection: "row", gap: 3, height: 10 },
  square: { flex: 1 },
});
