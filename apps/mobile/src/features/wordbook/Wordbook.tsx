import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type { Shown } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  NO_FILTERS,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useRouter } from "expo-router";
import { Suspense, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { goBack } from "@/lib/goBack";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { Book } from "./Book";
import { useGroupJump } from "./useGroupJump";
import { WordbookSkeleton } from "./WordbookSkeleton";

/** What the list shows: how many rows each label's group shows, and the search and filters. */
export type WordbookPlace = { shown: Shown; filters: WordbookFilters };

/** Each visit starts with each group's first rows and nothing filtered: the app doesn't remember filters. */
const START: WordbookPlace = { shown: FIRST_SHOWN, filters: NO_FILTERS };

/**
 * The Wordbook (round 52, option A's app board): BACK and the title strip,
 * then FOCUS TODAY, PROGRESS and the white panel with the search, FILTER and
 * the items grouped by label, all in one scroll. Until the pack's words and
 * the account's Wordbook are here, a skeleton in that layout. Changing the
 * search or a filter shows each group's first rows again. A PROGRESS count
 * scrolls to its group.
 */
export function Wordbook({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [place, setPlace] = useState(START);
  const { scroll, content, groupRef, jump } = useGroupJump();

  return (
    <Screen>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled">
        <View ref={content} style={styles.page}>
          <View style={styles.bar}>
            <PixelButton
              variant="quiet"
              label="<"
              accessibilityLabel={t("nav.backAria")}
              onPress={() => goBack(router, "/")}
              style={styles.back}
            />
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            {t("wordbook.title")}
          </Text>
          <Suspense fallback={<WordbookSkeleton />}>
            <Book
              packId={packId}
              place={place}
              jump={{ groupRef, jump }}
              onFilters={(filters) => setPlace({ shown: FIRST_SHOWN, filters })}
              onMore={(label) =>
                setPlace({
                  ...place,
                  shown: {
                    ...place.shown,
                    [label]: place.shown[label] + WORDBOOK.groupMore,
                  },
                })
              }
            />
          </Suspense>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 16, paddingBottom: 8 },
  bar: { flexDirection: "row", marginRight: 8 },
  back: { minWidth: 44, paddingHorizontal: 12 },
  // The area's title on a strip in the Wordbook's teal, as the web's top bar names it.
  title: {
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
