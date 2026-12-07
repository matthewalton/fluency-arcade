import {
  NO_FILTERS,
  type WordbookFilters,
  type WordbookOrder,
  type WordbookTab,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useRouter } from "expo-router";
import { Suspense, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { Book } from "./Book";
import { BookFrame } from "./BookFrame";
import { WordbookSkeleton } from "./WordbookSkeleton";

/** Which list the Wordbook shows: the tab, MISSED's ORDER, and the search and filters. */
export type WordbookPlace = {
  tab: WordbookTab;
  order: WordbookOrder;
  filters: WordbookFilters;
};

/** Each visit starts on MISSED, newest first, with nothing filtered: the app doesn't remember filters. */
const START: WordbookPlace = {
  tab: "missed",
  order: "newest",
  filters: NO_FILTERS,
};

/**
 * The Wordbook, as the web's at phone width: BACK and the title strip, then
 * the MISSED and BEST tabs over the white panel with the search, FILTER and
 * the list. Those show at once; only the list waits, on a skeleton in its
 * layout, for the pack's words and the account's first page.
 */
export function Wordbook({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [place, setPlace] = useState(START);

  return (
    <Screen>
      <View style={styles.bar}>
        <PixelButton
          variant="quiet"
          label="<"
          accessibilityLabel={t("nav.backAria")}
          onPress={() => router.dismissTo("/")}
          style={styles.back}
        />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {t("wordbook.title")}
      </Text>
      <Suspense
        fallback={
          <BookFrame place={place} onPlace={setPlace} counts={null} tiers={[]}>
            <WordbookSkeleton />
          </BookFrame>
        }
      >
        <Book packId={packId} place={place} onPlace={setPlace} />
      </Suspense>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", marginRight: 8 },
  back: { minWidth: 44, paddingHorizontal: 12 },
  // The area's title on a strip in the Wordbook's teal, as the web's top bar names it.
  title: {
    marginTop: 14,
    marginRight: 8,
    paddingVertical: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 5,
    color: colors.ink,
    textAlign: "center",
    backgroundColor: colors.player,
    borderWidth: BORDER,
    borderColor: colors.player,
    boxShadow: pixelShadow(6),
  },
});
