import { CROSS_ROWS } from "@fluency-arcade/core/config/pixelArt";
import {
  missMeaning,
  typedLetters,
} from "@fluency-arcade/core/game/minigames/typing-race/raceInput";
import type { RaceMiss } from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

/** The mistyped words at game over: each word, what was typed with its wrong letters red, and its meaning. */
export function RaceReview({
  misses,
  pack,
  heading,
}: {
  misses: RaceMiss[];
  pack: LanguagePack;
  /** Versus names whose words they are; solo shows TO REVIEW. */
  heading?: string;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;

  return (
    <View>
      <Text accessibilityRole="header" style={styles.heading}>
        {heading ?? t("toReview")}
      </Text>
      {/* Index keys: the list is fixed while shown. */}
      {misses.map((miss, i) => (
        <View key={i} style={styles.row}>
          <LangText t={langText(target, miss.shown)} style={styles.shown} />
          <View style={styles.line}>
            <View style={styles.icon}>
              <PixelArt rows={CROSS_ROWS} px={2} color={colors.wrongInk} />
            </View>
            <Text
              accessibilityLanguage={target.code}
              accessibilityLabel={`${t("youAnswered")} ${miss.typed}`}
              style={[styles.typed, { writingDirection: target.dir }]}
            >
              {/* Index keys: a word's letters keep their places. */}
              {typedLetters(miss.shown, miss.typed).map(({ ch, right }, j) => (
                <Text key={j} style={right ? null : styles.wrong}>
                  {ch}
                </Text>
              ))}
            </Text>
          </View>
          <LangText
            t={langText(base, missMeaning(pack, miss))}
            style={styles.meaning}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginBottom: 4,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.muted,
  },
  row: {
    gap: 2,
    paddingVertical: 12,
    borderTopWidth: 4,
    borderColor: colors.track,
  },
  shown: { fontSize: 23, lineHeight: 29, color: colors.ink },
  line: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  icon: { paddingTop: 7 },
  typed: {
    flex: 1,
    fontFamily: fonts.words,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ink,
  },
  wrong: { color: colors.wrongInk, backgroundColor: colors.wrongPale },
  meaning: { fontSize: 14, lineHeight: 18, color: colors.muted },
});
