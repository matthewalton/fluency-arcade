import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { filtersOn } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { colors, fonts } from "@/theme/theme";

import { FilterDialog } from "./FilterDialog";
import type { WordbookPlace } from "./Wordbook";

/** The search box's 8 × 8 magnifier, the web's. */
const SEARCH_ROWS = [
  "00111000",
  "01000100",
  "10000010",
  "10000010",
  "10000010",
  "01000100",
  "00111010",
  "00000001",
] as const;

/** FILTER's 9 × 8 funnel, the web's. */
const FUNNEL_ROWS = [
  "111111111",
  "011111110",
  "001111100",
  "000111000",
  "000111000",
  "000110000",
  "000110000",
  "000000000",
] as const;

/**
 * The row at the top of the panel, as on the web's phone layout: the search
 * box, and FILTER, which counts the filters that are on and opens ORDER AND
 * FILTERS.
 */
export function WordbookTools({
  place,
  onPlace,
  tiers,
  showOrder,
}: {
  place: WordbookPlace;
  onPlace: (place: WordbookPlace) => void;
  tiers: readonly number[];
  showOrder: boolean;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();
  const [open, setOpen] = useState(false);
  const { filters } = place;
  const on = filtersOn(filters);

  return (
    <View style={styles.tools}>
      <View style={styles.search}>
        <PixelArt rows={SEARCH_ROWS} px={2} color={colors.muted} />
        <TextInput
          accessibilityLabel={t("wordbook.search")}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          maxLength={WORDBOOK.searchMax}
          value={filters.text}
          onChangeText={(text) =>
            onPlace({ ...place, filters: { ...filters, text } })
          }
          style={styles.searchInput}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          on > 0 ? t("wordbook.filterOn", { n: on }) : undefined
        }
        onPress={() => {
          playSound("click");
          setOpen(true);
        }}
        style={[styles.filter, on > 0 && styles.filterOn]}
      >
        <PixelArt rows={FUNNEL_ROWS} px={2} color={colors.ink} />
        <Text style={styles.filterName}>{t("wordbook.filterButton")}</Text>
        {on > 0 && <Text style={styles.filterCount}>{on}</Text>}
      </Pressable>
      {open && (
        <FilterDialog
          place={place}
          onPlace={onPlace}
          tiers={tiers}
          showOrder={showOrder}
          onClose={() => setOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: "row", gap: 8, padding: 12, paddingBottom: 0 },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingLeft: 10,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  searchInput: {
    flex: 1,
    alignSelf: "stretch",
    paddingRight: 10,
    fontFamily: fonts.words,
    fontSize: 16,
    color: colors.ink,
  },
  filter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minWidth: 120,
    height: 40,
    paddingHorizontal: 12,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  filterOn: { backgroundColor: colors.accent },
  filterName: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.ink,
  },
  filterCount: {
    minWidth: 20,
    paddingHorizontal: 4,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    lineHeight: 20,
    color: colors.board,
    textAlign: "center",
    backgroundColor: colors.ink,
  },
});
