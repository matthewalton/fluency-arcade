import {
  dailySquares,
  type DailyStatus,
} from "@fluency-arcade/core/features/daily/daily";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { PixelFlame } from "./PixelFlame";

/** A daily challenge's status once its run is sent: `status` null when the run wasn't kept (offline). */
export type DailyLoad = { status: DailyStatus | null };

/**
 * A daily challenge's result under DAILY DONE: the count right, then the
 * streak as the DAY <n> chip (kept hidden at its own size while it loads, so
 * nothing moves when it arrives); offline, the count alone; for a run that
 * crossed midnight, the day-changed note under the count.
 */
export function DailyResult({
  state,
  load,
}: {
  state: DuelState;
  /** Undefined while the run is being sent. */
  load: DailyLoad | undefined;
}) {
  const t = useTranslations();
  const squares = dailySquares(state);
  const right = squares.filter((s) => s === "right").length;
  const status = load?.status;
  const dayChanged = status != null && !status.doneToday;
  const loading = status === undefined;

  return (
    <>
      <View style={styles.stats}>
        <Text
          accessibilityLabel={t("daily.rightAria", {
            n: right,
            total: squares.length,
          })}
          style={styles.count}
        >
          {t("daily.count", { n: right, total: squares.length })}
        </Text>
        {status !== null && !dayChanged && (
          <View
            accessibilityElementsHidden={loading}
            importantForAccessibility={loading ? "no-hide-descendants" : "yes"}
            style={[styles.stats, loading && styles.placeholder]}
          >
            <Text style={styles.dot}>·</Text>
            <View style={styles.streak}>
              <PixelFlame />
              <Text style={styles.day}>
                {t("daily.day", { n: status?.streak ?? 0 })}
              </Text>
            </View>
          </View>
        )}
      </View>
      {dayChanged && <Text style={styles.note}>{t("daily.dayChanged")}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", alignItems: "center", gap: 10 },
  count: { fontFamily: fonts.pixelBold, fontSize: 17, color: colors.ink },
  dot: { fontFamily: fonts.pixelBold, fontSize: 17, color: colors.muted },
  // The gold DAY <n> chip with the flame (round 46, R46Kit).
  streak: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  day: {
    fontFamily: fonts.pixelBold,
    fontSize: 17,
    letterSpacing: 1,
    color: colors.ink,
  },
  placeholder: { opacity: 0 },
  note: { fontFamily: fonts.words, fontSize: 15, color: colors.muted },
});
