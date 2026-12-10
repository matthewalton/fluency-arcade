import {
  type Board,
  isYou,
} from "@fluency-arcade/core/features/leaderboard/leaderboard";
import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { colors, fonts } from "@/theme/theme";

import { rowLabel } from "./labels";
import { PinnedRow } from "./PinnedRow";
import { ROW_HEIGHT, rowStyles } from "./rowStyles";

/** How many rows a board's top 10 holds: it is always this tall, so a short or empty board never changes size. */
const ROWS = 10;

/**
 * The chosen tab's board (board LbCPhone): the pack's language and ROUNDS,
 * the top 10, and the viewer's row pinned under it. Until the boards are
 * read (or while offline) it is the same frame with no rows, so nothing
 * jumps when they arrive.
 */
export function LeaderboardBoard({
  board,
  language,
  onPlay,
}: {
  /** Undefined until read. */
  board: Board | undefined;
  /** The pack's language name, heading the board. */
  language: LangTextValue;
  onPlay: () => void;
}) {
  const t = useTranslations();

  return (
    <View style={styles.board}>
      <View style={styles.head}>
        <LangText t={language} style={styles.language} />
        {/* Every row says its rounds, so screen readers skip the column's label. */}
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={styles.roundsLabel}
        >
          {t("leaderboard.rounds")}
        </Text>
      </View>
      {board && board.top.length > 0 ? (
        <View accessibilityRole="list" style={styles.list}>
          {board.top.map((entry, i) => (
            <View
              key={entry.username}
              accessible
              accessibilityLabel={rowLabel(entry, t)}
              style={[
                rowStyles.row,
                i > 0 && styles.rowNext,
                isYou(entry, board.you) && styles.rowYou,
              ]}
            >
              <Text
                style={[
                  rowStyles.rank,
                  entry.rank === 1 && styles.rankFirst,
                  entry.rank > 1 && entry.rank <= 3 && styles.rankTop,
                ]}
              >
                {entry.rank}
              </Text>
              <Text numberOfLines={1} style={rowStyles.name}>
                {entry.username}
              </Text>
              <Text style={rowStyles.score}>{entry.rounds}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={[styles.list, styles.empty]}>
          {board && (
            <>
              <Text style={styles.emptyText}>{t("leaderboard.empty")}</Text>
              <PixelButton
                label={t("leaderboard.start")}
                onPress={onPlay}
                labelStyle={rowStyles.buttonLabel}
              />
            </>
          )}
        </View>
      )}
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.dots}
      >
        ···
      </Text>
      <PinnedRow you={board?.you} onPlay={onPlay} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 14 },
  head: {
    flexDirection: "row",
    alignItems: "baseline",
    height: 28,
    paddingHorizontal: 6,
  },
  language: { fontSize: 18, color: colors.ink },
  roundsLabel: {
    marginLeft: "auto",
    fontFamily: fonts.pixel,
    fontSize: 11,
    letterSpacing: 3,
    color: colors.softInk,
  },
  list: { height: ROWS * ROW_HEIGHT },
  rowNext: { borderTopWidth: 2, borderColor: colors.track },
  rowYou: { backgroundColor: colors.playerPale },
  rankFirst: { backgroundColor: colors.accent },
  rankTop: { color: colors.board, backgroundColor: colors.ink },
  empty: { alignItems: "center", justifyContent: "center", gap: 16 },
  emptyText: { fontFamily: fonts.words, fontSize: 18, color: colors.ink },
  dots: {
    height: 20,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    lineHeight: 20,
    letterSpacing: 2,
    color: colors.muted,
    textAlign: "center",
  },
});
