import {
  type GameRow,
  typicalMs,
} from "@fluency-arcade/core/features/wordbook/gameRows";
import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import { gameWayText } from "@fluency-arcade/core/features/wordbook/wayText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { DotChart } from "./DotChart";

const SWATCHES = [
  { key: "wordbook.card.keyRight", color: colors.player },
  { key: "wordbook.outcomes.wrong", color: colors.wrongInk },
  { key: "wordbook.outcomes.timeout", color: colors.muted },
] as const;

/**
 * BY GAME, as the web's at phone width: one row per game and direction with
 * its count and typical speed, its dot chart full width under them, then the
 * chart's key.
 */
export function ByGame({
  pack,
  games,
}: {
  pack: LanguagePack;
  /** At least one row. */
  games: GameRow[];
}) {
  const t = useTranslations();

  return (
    <>
      <View style={styles.byGame}>
        <Text style={styles.head}>{t("wordbook.card.byGame")}</Text>
        {games.map((g) => {
          const way = gameWayText(t, pack.meta, g);

          return (
            <View
              key={`${g.minigame}:${g.direction ?? ""}`}
              style={styles.game}
            >
              <View style={styles.top}>
                <View accessible style={styles.name}>
                  <Text style={[styles.way, g.weak && styles.weak]}>{way}</Text>
                  <Text style={[styles.count, g.weak && styles.weak]}>
                    {t(
                      g.weak
                        ? "wordbook.card.gameCountWeak"
                        : "wordbook.card.gameCount",
                      { right: g.right, total: g.total },
                    )}
                  </Text>
                </View>
                <View accessible style={styles.typical}>
                  <Text style={styles.typicalValue}>
                    {secondsText(typicalMs(g.strip), t)}
                  </Text>
                  <Text style={styles.typicalLabel}>
                    {t("wordbook.card.typical")}
                  </Text>
                </View>
              </View>
              <DotChart strip={g.strip} way={way} />
            </View>
          );
        })}
      </View>
      <View style={styles.key}>
        {SWATCHES.map((s) => (
          <View key={s.key} style={styles.keyItem}>
            <View style={[styles.swatch, { backgroundColor: s.color }]} />
            <Text style={styles.keyText}>{t(s.key)}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  byGame: { borderTopWidth: 3, borderColor: colors.ink },
  head: {
    paddingTop: 8,
    paddingBottom: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  game: {
    gap: 6,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderColor: colors.line,
  },
  top: { flexDirection: "row", alignItems: "center", gap: 16 },
  name: { flex: 1, gap: 2 },
  way: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
  count: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.muted,
  },
  weak: { color: colors.wrongInk },
  typical: { alignItems: "flex-end", gap: 1 },
  typicalValue: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    lineHeight: 22,
    color: colors.ink,
  },
  typicalLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 11,
    letterSpacing: 2,
    color: colors.muted,
  },
  key: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 16,
    rowGap: 6,
  },
  keyItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  swatch: { width: 13, height: 13, borderWidth: 2, borderColor: colors.ink },
  keyText: { fontFamily: fonts.pixel, fontSize: 12, color: colors.muted },
});
