import {
  NO_FILTERS,
  WORDBOOK_TABS,
  type WordbookTab,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import type { WordbookPlace } from "./Wordbook";
import { WordbookTools } from "./WordbookTools";

/** Each tab's count as it shows: its items, or the matches out of them while its list is filtered. */
export type TabCounts = Record<WordbookTab, string>;

/**
 * The Wordbook's frame: the MISSED and BEST tabs, with their counts once
 * read (`counts`, null until then), over the white panel that holds the
 * search and FILTER, then `children`: the list, a skeleton or a message.
 * Changing tab starts that tab's list unfiltered.
 */
export function BookFrame({
  place,
  onPlace,
  counts,
  tiers,
  showOrder = false,
  children,
}: {
  place: WordbookPlace;
  onPlace: (place: WordbookPlace) => void;
  counts: TabCounts | null;
  /** The pack's tiers, the Difficulty filter's choices. */
  tiers: readonly number[];
  /** MISSED's ORDER, once it has two items or more. */
  showOrder?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <View style={styles.book}>
      <View
        accessibilityRole="tablist"
        accessibilityLabel={t("wordbook.tabsLabel")}
        style={styles.tabs}
      >
        {WORDBOOK_TABS.map((tab) => {
          const on = tab === place.tab;

          return (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                if (!on) {
                  onPlace({ ...place, tab, filters: NO_FILTERS });
                }
              }}
              style={[styles.tab, on && styles.tabOn]}
            >
              <Text style={[styles.tabName, on && styles.tabNameOn]}>
                {tab === "missed" ? t("wordbook.missed") : t("wordbook.best")}
                <Text style={styles.tabCount}> {counts?.[tab] ?? ""}</Text>
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.panel}>
        <WordbookTools
          place={place}
          onPlace={onPlace}
          tiers={tiers}
          showOrder={showOrder}
        />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  book: { flex: 1, gap: 12, marginTop: 16, marginRight: 8, marginBottom: 8 },
  tabs: { flexDirection: "row", borderWidth: BORDER, borderColor: colors.line },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
  },
  tabOn: { backgroundColor: colors.player },
  tabName: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.board,
  },
  tabNameOn: { color: colors.ink },
  tabCount: { fontFamily: fonts.pixel },
  panel: {
    flex: 1,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.player,
    boxShadow: pixelShadow(8, colors.player),
  },
});
