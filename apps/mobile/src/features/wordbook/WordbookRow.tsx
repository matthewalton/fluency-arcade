import { labelMeta } from "@fluency-arcade/core/features/wordbook/labelText";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { GameFilter } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { langText, targetText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

import { WordbookDetails } from "./WordbookDetails";
import { wordStatsQuery } from "./wordbookQueries";

/** The 7 × 4 chevron of a row and a group's header, the web's: down while shut, up while open. */
export const DOWN_ROWS = ["1000001", "0100010", "0010100", "0001000"] as const;
export const UP_ROWS = ["0001000", "0010100", "0100010", "1000001"] as const;

const TONE_INK = { good: colors.goodInk, bad: colors.badInk } as const;

/**
 * One item of a label's group: its words and its label's stat. Tapping
 * opens it to show why it has the label and its stats; pressing down
 * already asks for them, so most opens show them at once.
 */
export function WordbookRow({
  pack,
  entry,
  at,
  game,
  open,
  onToggle,
}: {
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, for the WHY line. */
  at: Date;
  /** The Game filter, so the opened row's run is the one RUN filtered by. */
  game: GameFilter;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const item = findItem(pack, entry.itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const baseWord = item.kind === "word" ? item.base[0] : item.base;
  const { main, sub, tone } = labelMeta(entry.label, entry, t);
  // Pressing down asks for the stats before the tap opens the row.
  const prefetch = async () => {
    try {
      await queryClient.query(wordStatsQuery(pack.meta.id, entry.itemId));
    } catch {
      // Nothing to show yet: opening the row asks again and shows the failure.
    }
  };

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPressIn={() => {
          void prefetch();
        }}
        onPress={onToggle}
        style={[styles.head, open && styles.headOpen]}
      >
        <View style={styles.words}>
          <LangText t={targetText(target, item)} style={styles.target} />
          <LangText
            t={langText(base, baseWord)}
            numberOfLines={1}
            style={styles.base}
          />
        </View>
        <View style={styles.meta}>
          <Text style={[styles.metaMain, tone && { color: TONE_INK[tone] }]}>
            {main}
          </Text>
          <Text style={styles.metaSub}>{sub}</Text>
        </View>
        <View style={[styles.chevron, open && styles.chevronOpen]}>
          <PixelArt
            rows={open ? UP_ROWS : DOWN_ROWS}
            px={2}
            color={open ? colors.board : colors.ink}
          />
        </View>
      </Pressable>
      {open && (
        <WordbookDetails pack={pack} entry={entry} at={at} game={game} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.board,
  },
  headOpen: { backgroundColor: colors.track },
  words: {
    flex: 1,
    flexDirection: "row",
    alignItems: "baseline",
    gap: 12,
    minWidth: 0,
  },
  target: { flexShrink: 0, fontSize: 20, color: colors.ink },
  base: { flexShrink: 1, fontSize: 15, color: colors.softInk },
  meta: { alignItems: "flex-end", gap: 4 },
  metaMain: { fontFamily: fonts.pixelBold, fontSize: 16, color: colors.ink },
  metaSub: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.muted,
  },
  chevron: {
    alignItems: "center",
    justifyContent: "center",
    width: 28,
    height: 28,
    backgroundColor: colors.track,
  },
  chevronOpen: { backgroundColor: colors.ink },
});
