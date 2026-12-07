import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type { WordbookEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type {
  GameFilter,
  WordbookOrder,
  WordbookTab,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { WordbookRow } from "./WordbookRow";
import { SkeletonRows } from "./WordbookSkeleton";

/**
 * A tab's rows in React Native's own list, which draws only the rows near
 * the screen: reaching its end asks for the next page (`onEnd`). One row is
 * open at a time. BEST's line sits above its rows.
 */
export function WordbookRows({
  pack,
  tab,
  order,
  game,
  entries,
  busy,
  loadingMore,
  onEnd,
}: {
  pack: LanguagePack;
  tab: WordbookTab;
  order: WordbookOrder;
  game: GameFilter;
  entries: WordbookEntry[];
  /** The rows shown are the unfiltered ones, until the filtered list is here. */
  busy: boolean;
  /** The next page is on its way. */
  loadingMore: boolean;
  onEnd: () => void;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState<string | null>(null);

  return (
    <FlatList
      data={entries}
      extraData={open}
      keyExtractor={(e) => e.itemId}
      renderItem={({ item }) => (
        <WordbookRow
          pack={pack}
          entry={item}
          tab={tab}
          order={order}
          game={game}
          open={open === item.itemId}
          onToggle={() => {
            setOpen(open === item.itemId ? null : item.itemId);
          }}
        />
      )}
      ItemSeparatorComponent={Rule}
      ListHeaderComponent={
        tab === "best" ? (
          <Text style={styles.intro}>
            {t("wordbook.bestIntro", { n: WORDBOOK.bestMinAnswers })}
          </Text>
        ) : undefined
      }
      ListFooterComponent={loadingMore ? <SkeletonRows count={2} /> : undefined}
      onEndReached={onEnd}
      onEndReachedThreshold={0.5}
      accessibilityState={{ busy }}
      style={[styles.list, busy && styles.busy]}
    />
  );
}

/** The light rule between two rows. */
function Rule() {
  return <View style={styles.rule} />;
}

const styles = StyleSheet.create({
  list: { flex: 1, marginTop: 8, borderTopWidth: 3, borderColor: colors.track },
  busy: { opacity: 0.55 },
  rule: { height: 3, backgroundColor: colors.track },
  intro: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 22,
    color: colors.softInk,
  },
});
