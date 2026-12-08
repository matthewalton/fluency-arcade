import type { DuelState } from "@fluency-arcade/core/game/duel";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { HeartRow } from "@/components/ui/HeartRow";
import { colors, fonts } from "@/theme/theme";

/** A player's pairs on a shared Matching pairs board, in their claimed tiles' colour. */
function PairCount({
  n,
  who,
  rival,
}: {
  n: number;
  who: string;
  rival: boolean;
}) {
  const t = useTranslations();

  return (
    <Text
      accessibilityLabel={t("versus.pairsAria", { who, n })}
      style={[styles.pairs, rival && styles.rivalPairs]}
    >
      {n}
    </Text>
  );
}

/**
 * Your hearts on the left, the other player's on the right, names on the
 * inner side, so a long name truncates instead of moving the hearts. On a
 * shared Matching pairs board each side also counts that player's pairs.
 */
export function VersusHud({
  state,
  rivalName,
  pairs,
}: {
  state: DuelState;
  rivalName: string;
  /** Each player's pairs on the shared board; absent for the other games. */
  pairs?: { you: number; rival: number };
}) {
  const t = useTranslations();
  const { hearts, maxHearts } = state;

  return (
    <View style={styles.hud}>
      <View style={styles.side}>
        <HeartRow
          count={hearts.you}
          max={maxHearts}
          label={t("heartsAria", {
            who: t("you"),
            n: hearts.you,
            max: maxHearts,
          })}
        />
        <View style={styles.who}>
          <Text style={styles.you}>{t("you")}</Text>
          {pairs && <PairCount n={pairs.you} who={t("you")} rival={false} />}
        </View>
      </View>
      <View style={[styles.side, styles.rivalSide]}>
        <HeartRow
          count={hearts.rival}
          max={maxHearts}
          color={colors.rival}
          label={t("heartsAria", {
            who: rivalName,
            n: hearts.rival,
            max: maxHearts,
          })}
        />
        <View style={styles.who}>
          {pairs && <PairCount n={pairs.rival} who={rivalName} rival />}
          <Text numberOfLines={1} style={styles.rival}>
            {rivalName}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hud: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 14,
    paddingTop: 22,
    paddingBottom: 10,
  },
  side: { flexShrink: 1, gap: 6 },
  rivalSide: { alignItems: "flex-end" },
  who: { flexDirection: "row", alignItems: "center", gap: 8, maxWidth: "100%" },
  you: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.playerInk,
  },
  rival: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.rivalInk,
  },
  pairs: {
    minWidth: 26,
    paddingHorizontal: 4,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    color: colors.ink,
    textAlign: "center",
    backgroundColor: colors.playerPale,
  },
  rivalPairs: { backgroundColor: colors.rivalPale },
});
